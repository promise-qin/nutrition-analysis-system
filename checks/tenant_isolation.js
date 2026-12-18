#!/usr/bin/env node
/**
 * tenant_isolation.js —— 多租户隔离负向验证脚本（001-admin-console T12 / FR-007 / SC-002）
 *
 * 形态定夺（spec 开放问题，plan F12）：独立 Node 脚本进 checks/，不引入 vitest/测试框架
 * （Node ≥22 原生 fetch 零依赖）。手动执行不接 run_all 链——run_all 零后端依赖的既有设计不破坏。
 *
 * 前置：docker compose up -d（MySQL/Redis 双 healthy）+ 后端启动（48080，
 * `curl -sf http://localhost:48080/actuator/health` 返回 UP）。
 *
 * 断言口径（2026-12-18 用户拍板：双路径全验）：
 *   ① 越权头路径（A 会话 + 请求头 tenant-id=B）→ 业务码非 0（403 越权拒绝——spec 场景 2
 *      字面路径，TenantSecurityWebFilter 每请求比对 token 租户与 tenant-id 头）
 *   ② 诚实头路径（A 会话 + A 头 + B 的 userId）→ code:0 且 data:null（MyBatis-Plus 行级过滤
 *      拼接 tenant_id 条件查不到 → getUser null → success(null)，不泄露目标数据）
 *   两条路径均为隔离成立的证明；②的 code:0 形态与 spec 场景 2 字面"业务码非 0"的偏差
 *   已登记 specs/001-admin-console/tasks.md 偏差清单。
 *
 * 断言设计参照（2026-12-18 调研）：TestChimp/Phenomic/ONES 多租户隔离测试指南——
 *   双租户种子（attacker A + victim B）、正向控制（owner 自读成功，防"后端全拒绝也全绿"
 *   假阴性）、canary 无泄露（响应体全文不含目标租户敏感字段）、无 token 401 边界。
 *
 * 幂等（2026-12-18 用户拍板：先删后建）：测试租户名固定（iso-test-a/iso-test-b），每次运行
 *   先按名查旧租户并 deleteTenant（软删），再全新创建。软删数据经行级过滤不可见，
 *   dev 库可接受（T8-T10 走查数据还原先例同口径）。
 *
 * 测试租户自建路径（plan F12）：种子租户 121/122 管理员密码明文未知，不可依赖——用租户 1
 *   admin 登录调 createTenant 自建（自带 username/password，服务端事务内自动建角色+管理员+
 *   BCrypt 密码；种子套餐 111 含 system:user:query/system:tenant:create 等权限，前置满足）。
 *
 * 退出码：0 断言全过；1 任一断言失败（跑完全量再报，不早退）。红绿验证法：临时改断言
 *   期望值 → exit 1 → 复原复绿（防"确认实现式"脚本）。
 */
'use strict';

// ---------- 常量 ----------
const BASE = 'http://127.0.0.1:48080';
const API = `${BASE}/admin-api`;
const TENANT_A = { name: 'iso-test-a', admin: 'isoadmina' }; // 用户名 4-30 位字母数字，带租户区分
const TENANT_B = { name: 'iso-test-b', admin: 'isoadminb' };
const ADMIN_PASSWORD = 'Iso#Test1'; // 4-16 位（@Length 约束）
const SEED_PACKAGE_ID = 111;        // 种子套餐「普通套餐」：257 菜单含用户查询/租户全套权限
const CANARY = TENANT_B.admin;      // B 管理员用户名即 canary 标记（Phenomic unique marker 口径）

// ---------- 断言框架（累计计数+红绿摘要；失败置 exitCode=1 不早退） ----------
let pass = 0;
let failCount = 0;
const results = [];
function assert(name, actual, expected) {
  const ok = actual === expected;
  ok ? pass++ : failCount++;
  results.push(`  ${ok ? '✓' : '✗'} ${name}${ok ? '' : ` — 期望 ${JSON.stringify(expected)} 实得 ${JSON.stringify(actual)}`}`);
  if (!ok) process.exitCode = 1;
}
function section(title) { results.push(`\n[${title}]`); }

// ---------- HTTP 工具（原生 fetch，CommonResult HTTP 恒 200） ----------
async function apiFetch(method, path, { token, tenantId, body, omitTenantHeader } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!omitTenantHeader) headers['tenant-id'] = String(tenantId);
  const res = await fetch(`${API}${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* 保留 null，调用方断言处理 */ }
  return { status: res.status, json, text };
}

// ---------- 主流程 ----------
async function main() {
  // 前置：健康检查 fail-fast（含处置提示）
  try {
    const health = await fetch(`${BASE}/actuator/health`, { signal: AbortSignal.timeout(5000) });
    const body = await health.text();
    if (!body.includes('"UP"')) {
      process.stderr.write(`[tenant_isolation] 后端健康检查异常：${health.status} ${body}\n`);
      process.exit(1);
    }
  } catch (e) {
    process.stderr.write(`[tenant_isolation] 后端 48080 不可达：${e.message}\n`);
    process.stderr.write('  前置：docker compose up -d 双容器 healthy 后，启动后端（48080），\n');
    process.stderr.write('  curl -sf http://localhost:48080/actuator/health 应返回 "status":"UP"\n');
    process.exit(1);
  }

  section('阶段 0 幂等清理（先删后建）');
  // 租户 1 admin 登录（种子凭证——T5 走查实测口径）
  const adminLogin = await apiFetch('POST', '/system/auth/login',
    { tenantId: 1, body: { username: 'admin', password: 'admin123' } });
  if (!adminLogin.json || adminLogin.json.code !== 0) {
    process.stderr.write(`[tenant_isolation] 租户 1 admin 登录失败：${adminLogin.text}\n`);
    process.exit(1);
  }
  const adminToken = adminLogin.json.data.accessToken;
  results.push('  ✓ 租户 1 admin 登录（幂等清理前置）');

  for (const t of [TENANT_A, TENANT_B]) {
    const lookup = await apiFetch('GET', `/system/tenant/get-id-by-name?name=${t.name}`, { token: adminToken, tenantId: 1 });
    const oldId = lookup.json && lookup.json.code === 0 ? lookup.json.data : null;
    if (oldId != null) {
      const del = await apiFetch('DELETE', `/system/tenant/delete?id=${oldId}`, { token: adminToken, tenantId: 1 });
      if (!del.json || del.json.code !== 0) {
        process.stderr.write(`[tenant_isolation] 旧测试租户 ${t.name} 清理失败：${del.text}\n`);
        process.exit(1);
      }
    }
    results.push(`  ✓ 旧测试租户 ${t.name} 清理（${oldId == null ? '不存在，跳过' : `删除 #${oldId}`}）`);
  }

  section('断言组① 登录联通（FR-007 前置面）');
  // a1: 登录不带 tenant-id 头 → 400「请求的租户标识未传递」（TenantSecurityWebFilter:89-93）
  const a1 = await apiFetch('POST', '/system/auth/login',
    { omitTenantHeader: true, body: { username: 'admin', password: 'admin123' } });
  assert('a1 无 tenant-id 头登录被拒（业务码）', a1.json ? a1.json.code : null, 400);

  // a2: 正确租户头 + 错误密码 → 业务码非 0
  const a2 = await apiFetch('POST', '/system/auth/login',
    { tenantId: 1, body: { username: 'admin', password: 'wrong-password' } });
  assert('a2 错误密码登录被拒（业务码非 0）', a2.json ? a2.json.code !== 0 : false, true);

  // a3: admin/admin123 正确登录（复用 adminLogin）→ code=0 且 accessToken 非空
  assert('a3 正确凭证登录成功（code=0）', adminLogin.json.code, 0);
  assert('a3 正确凭证登录成功（accessToken 非空）', Boolean(adminLogin.json.data.accessToken), true);

  // a4: 无 Authorization 访问受保护接口 → 业务码 401（AuthenticationEntryPointImpl）
  const a4 = await apiFetch('GET', '/system/user/page?pageNo=1&pageSize=10', { tenantId: 1 });
  assert('a4 无 token 访问受保护接口 401（业务码）', a4.json ? a4.json.code : null, 401);

  section('阶段 2 自建测试租户（plan F12 路径）');
  const expireTime = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString();
  const tenantIds = {};
  const userInfos = {};
  for (const t of [TENANT_A, TENANT_B]) {
    const created = await apiFetch('POST', '/system/tenant/create', {
      token: adminToken, tenantId: 1,
      body: {
        name: t.name, contactName: `T12-${t.name}`, contactMobile: '',
        status: 0, packageId: SEED_PACKAGE_ID, expireTime, accountCount: 10,
        username: t.admin, password: ADMIN_PASSWORD,
      },
    });
    if (!created.json || created.json.code !== 0) {
      process.stderr.write(`[tenant_isolation] 测试租户 ${t.name} 创建失败：${created.text}\n`);
      process.exit(1);
    }
    tenantIds[t.name] = created.json.data;
    // 自建租户管理员登录（拿 token 与 userId——AuthLoginRespVO 含 userId）
    const login = await apiFetch('POST', '/system/auth/login',
      { tenantId: created.json.data, body: { username: t.admin, password: ADMIN_PASSWORD } });
    if (!login.json || login.json.code !== 0) {
      process.stderr.write(`[tenant_isolation] 测试租户 ${t.name} 管理员登录失败：${login.text}\n`);
      process.exit(1);
    }
    userInfos[t.name] = { token: login.json.data.accessToken, userId: login.json.data.userId };
    results.push(`  ✓ 租户 ${t.name} 创建（#${created.json.data}）+ 管理员登录`);
  }

  section('断言组② 隔离负向（FR-007/SC-002 核心，双路径口径）');
  const { token: tokenA, userId: userIdA } = userInfos[TENANT_A.name];
  const { token: tokenB, userId: userIdB } = userInfos[TENANT_B.name];
  const idA = tenantIds[TENANT_A.name];
  const idB = tenantIds[TENANT_B.name];

  // b0: 正向控制（Phenomic 口径）——A 会话读自己 → code:0 且 data 非 null（防全拒绝假阴性）
  const b0 = await apiFetch('GET', `/system/user/get?id=${userIdA}`, { token: tokenA, tenantId: idA });
  assert('b0 正向控制：A 读自身 userId 成功（code=0）', b0.json ? b0.json.code : null, 0);
  assert('b0 正向控制：A 读自身 userId 返回数据', Boolean(b0.json && b0.json.data), true);

  // b1: 越权头（A 会话 + tenant-id=B 头）读 B 用户 → 业务码非 0（403，spec 场景 2 字面路径）
  const b1 = await apiFetch('GET', `/system/user/get?id=${userIdB}`, { token: tokenA, tenantId: idB });
  assert('b1 A 会话携 B 租户头访问被拒（业务码非 0）', b1.json ? b1.json.code !== 0 : false, true);
  assert('b1 拒绝码为 403（TenantSecurityWebFilter 越权）', b1.json ? b1.json.code : null, 403);

  // b2: 诚实头（A 会话 + A 头 + B 的 userId）→ code:0 且 data:null（行级过滤不泄露）
  //    注：success(null) 序列化得 "data":null；data 键缺失（undefined≠null）按隔离失败处理（fail-closed）
  const b2 = await apiFetch('GET', `/system/user/get?id=${userIdB}`, { token: tokenA, tenantId: idA });
  assert('b2 A 诚实头查 B 用户 data=null（行级过滤）', b2.json && 'data' in b2.json ? b2.json.data : 'missing-key', null);
  assert('b2 响应体全文不含 B 管理员用户名（canary 无泄露）', b2.text.includes(CANARY), false);

  // b3: A 用户列表仅含本租户用户（不含 B 管理员 userId 与 canary）
  const b3 = await apiFetch('GET', '/system/user/page?pageNo=1&pageSize=100', { token: tokenA, tenantId: idA });
  const b3List = (b3.json && b3.json.code === 0 && b3.json.data && b3.json.data.list) || [];
  assert('b3 A 用户列表不含 B 管理员 userId', b3List.some((u) => u.id === userIdB), false);
  assert('b3 A 用户列表不含 B 管理员用户名（canary）', b3List.some((u) => u.username === CANARY), false);
  assert('b3 A 用户列表非空（本租户管理员在列）', b3List.length > 0, true);

  // b4: 对称补强——B 会话 + A 头 → 业务码非 0（SC-002 "A 会话请求 B 资源全量拒绝" 对称面）
  const b4 = await apiFetch('GET', `/system/user/get?id=${userIdA}`, { token: tokenB, tenantId: idA });
  assert('b4 B 会话携 A 租户头访问被拒（业务码非 0）', b4.json ? b4.json.code !== 0 : false, true);
  assert('b4 拒绝码为 403', b4.json ? b4.json.code : null, 403);

  section('阶段 4 幂等收尾（清理测试租户）');
  for (const t of [TENANT_A, TENANT_B]) {
    const del = await apiFetch('DELETE', `/system/tenant/delete?id=${tenantIds[t.name]}`, { token: adminToken, tenantId: 1 });
    assert(`收尾删除 ${t.name}（软删）`, del.json ? del.json.code : null, 0);
  }
  // 还原核对（T8-T10 走查数据还原先例）：删除后按名查均不存在
  for (const t of [TENANT_A, TENANT_B]) {
    const lookup = await apiFetch('GET', `/system/tenant/get-id-by-name?name=${t.name}`, { token: adminToken, tenantId: 1 });
    assert(`还原核对 ${t.name} 已不存在`, lookup.json ? lookup.json.data : 'still-exists', null);
  }

  // ---------- 红绿摘要（计数= assert 调用数 18；results 含 2 行流程行不计断言） ----------
  const total = pass + failCount;
  process.stdout.write(`\n租户隔离验证（tenant_isolation.js）—— 共 ${total} 项断言\n`);
  process.stdout.write(results.join('\n'));
  process.stdout.write(`\n${'='.repeat(60)}\n结果：${pass}/${total} PASS${failCount ? `，${failCount} FAIL` : ''}\n`);
}

main().catch((e) => {
  process.stderr.write(`[tenant_isolation] 未捕获异常：${e.stack || e.message}\n`);
  process.exit(1);
});
