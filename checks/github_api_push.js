#!/usr/bin/env node
/**
 * github_api_push.js —— github.com git 传输不可用时的 API 后备推送（ADR 003；pitfalls github.com 条）
 *
 * 背景：沙箱出网经 LiteSandbox 代理 → 系统代理 → GitHub，github.com（git push 的传输端点）经
 * 57.155.223.x 路由阵发不可用（冷窗口实测可 20 分钟+），api.github.com（20.205.243.168 亚太边缘）
 * 同代理链路下稳定。git push 失败（网络错）时用本脚本推送；pull 不适用（等窗口或稍后重试）。
 *
 * 用法：node checks/github_api_push.js     （无参数——只操作当前分支，防参数注入）
 *
 * 安全设计（三层防"绕过禁止 push main"）：
 *   1. 本脚本 fail-closed 拒绝 main（ADR 003：main 只接受 PR squash 合入）——API 路径不经
 *      git 传输，commit_gate 看不到脚本内部，这道闸在脚本内。
 *   2. commit_gate 已识别本脚本的调用（视同 git push）——即使本脚本被篡改，hook 层仍拦。
 *   3. coding-discipline 第 10 条：git 网络命令直接发出、不包装；本脚本是 API 通道不是 git 包装。
 *
 * SHA 一致性（2026-12-07 定案实验）：GitHub API 原样保留 author/committer 的时区偏移
 * （POST `+08:00` 得到的 commit 即本地 `+0800`），唯一差异是 message 尾部换行（本地有、API 无）。
 * 因此：message 去尾换行 + date 用本地偏移 ISO 格式 → API 创建的 commit 与本地 SHA 完全一致，
 * 无需任何本地对齐。本脚本每步校验 SHA，任何不一致立即失败（fail-closed）。
 *
 * 流程：拒 main → 文档门禁（run_all --gate）→ 差集 → 远程 ref（不存在则创建）→ 祖先校验 →
 *       逐 commit（blob → tree → commit，全 SHA 比对）→ PATCH ref（force:false）→ 回读校验 →
 *       update-ref 对齐追踪引用。token 由 gh 从 keyring 注入，本脚本不经手。
 *
 * 退出码：0 成功或无领先 commit；1 拒绝/失败（stderr 说明下一步）。
 */
'use strict';
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PROJECT_DIR = path.resolve(__dirname, '..');
const GH = 'C:\\Program Files\\GitHub CLI\\gh.exe'; // 沙箱 PATH 不刷新，全路径（pitfalls）
const REPO_API = 'repos/promise-qin/nutrition-analysis-system';
const PROTECTED = 'main';

// ---------- 工具 ----------
// git：默认 trim（便于 rev-parse 等取值）；cat-file 用 raw——commit 对象的 message 以 \n 结尾，
// trim 会吃掉尾换行导致 API 重建的 commit 与本地字节不一致（2026-12-07 E2E 实测）。
// maxBuffer 512MB：默认 1MB 曾在 004 T6（种子 SQL 大 diff ~4.3MB）触发 ENOBUFS——
// cat-file/diff 类全量内容输出的上限（2026-12-29 修复，pitfalls 登记）
const git = (args, raw = false) => {
  const out = execFileSync('git', args, { cwd: PROJECT_DIR, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
  return raw ? out : out.trim();
};
const fail = (msg) => { process.stderr.write(`[api_push] ${msg}\n`); process.exit(1); };
const log = (msg) => process.stderr.write(`[api_push] ${msg}\n`);

// gh api 封装：JSON --input；TLS 超时重试 2 次（实测 api 通道偶发抖动 ~1/20）
function ghApi(method, endpoint, body, retries = 2) {
  const tmp = path.join(PROJECT_DIR, 'temp', `_api_${Date.now()}.json`);
  for (let i = 0; i <= retries; i++) {
    try {
      fs.writeFileSync(tmp, JSON.stringify(body ?? {}));
      const args = ['api', '-X', method, endpoint];
      if (body !== undefined) args.push('--input', tmp);
      else args.push('--jq', '.');
      const r = execFileSync(GH, args, { encoding: 'utf8', timeout: 30000 });
      fs.unlinkSync(tmp);
      return JSON.parse(r || '{}');
    } catch (e) {
      const msg = String(e.message || e);
      fs.existsSync(tmp) && fs.unlinkSync(tmp);
      const http = /HTTP 4\d\d/.exec(msg);
      if (http) throw e; // 4xx 是语义错误（如 404/422），不重试
      if (i === retries) throw e;
      log(`API 调用失败（${msg.split('\n')[0].slice(0, 80)}），重试 ${i + 1}/${retries}...`);
      execFileSync('node', ['-e', 'setTimeout(()=>{},3000)']); // sleep 3s
    }
  }
}

// ISO 日期带本地偏移：Unix 秒 + git 原始偏移（如 +0800）→ "2026-12-07T15:30:26+08:00"
function isoWithOffset(unixSec, offset) {
  const sign = offset[0] === '-' ? '-' : '+';
  const h = parseInt(offset.slice(1, 3), 10) || 0;
  const m = parseInt(offset.slice(3, 5), 10) || 0;
  const d = new Date((unixSec + (sign === '+' ? 1 : -1) * (h * 3600 + m * 60)) * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}${sign}${p(h)}:${p(m)}`;
}

// ---------- 1. 拒 main（fail-closed，第一道闸） ----------
const branch = git(['symbolic-ref', '--short', 'HEAD']).trim();
if (branch === PROTECTED) {
  fail(`拒绝：当前分支是 ${PROTECTED}——main 只接受 PR squash 合入（ADR 003）。API 路径不经 git 传输，此闸在脚本内。\n  → git switch -c agent/<slug> 后重试`);
}
if (branch === '(detached)' || !branch) fail('无法确定当前分支（detached HEAD？）——请在特性分支上运行');

// ---------- 2. 文档门禁（与 git push 路径同一检查，fail-closed） ----------
log(`当前分支 ${branch}，先跑文档门禁...`);
const gate = spawnSync('node', [path.join(PROJECT_DIR, 'checks', 'run_all.js'), '--gate'], { cwd: PROJECT_DIR, encoding: 'utf8' });
if (gate.status !== 0) {
  fail(`文档门禁未通过（run_all --gate exit ${gate.status}），拒推：\n${(gate.stdout || gate.stderr || '').split('\n').slice(-6).join('\n')}`);
}

// ---------- 3. 差集 ----------
const remoteRef = `refs/remotes/origin/${branch}`;
let remoteSha = null;
try { remoteSha = git(['rev-parse', '--verify', '-q', remoteRef]); } catch (_) { /* 尚无追踪引用 */ }
// 新分支（无追踪引用）时差集基点用 origin/main：本项目特性分支一律自 main 切出（ADR 003）。
// 不得用 HEAD 全历史——那会把 37 个已合入 main 的 commit 重新"推"一遍（虽 SHA 校验会过，但语义错误）。
const base = remoteSha || git(['rev-parse', '--verify', '-q', 'origin/main']);
if (!base) fail('无法确定差集基点：既无 origin/<branch> 追踪引用，也无 origin/main——先 git fetch 或直接推送一次');
const ahead = git(['rev-list', '--reverse', `${base}..HEAD`]).split('\n').filter(Boolean);
if (ahead.length === 0) { log('无领先 commit（本地与 origin/ 一致或已推送）'); process.exit(0); }
log(`领先 ${ahead.length} 个 commit（基点 ${base.slice(0, 7)}），走 API 推送...`);

// ---------- 4. 远程 ref（API 读；不存在则创建） ----------
let remoteHead = null;
try {
  const r = ghApi('GET', `${REPO_API}/git/ref/heads/${branch}`, undefined);
  remoteHead = r.object && r.object.sha;
} catch (e) {
  if (!/HTTP 404/.test(String(e.message || e))) fail(`读远程 ref 失败：${String(e.message || e).split('\n')[0]}`);
  log(`远程无 ${branch} 分支，将创建`);
}
if (remoteHead) {
  // ---------- 5. 祖先校验（并发推送保护） ----------
  const anc = spawnSync('git', ['merge-base', '--is-ancestor', remoteHead, 'HEAD'], { cwd: PROJECT_DIR });
  if (anc.status !== 0) {
    fail(`远程 ${branch}（${remoteHead.slice(0, 7)}）不是本地 HEAD 的祖先——远程已被并发推进或本地被改写。\n  → 先 git fetch 对齐（或 gh api 查看远程状态），不要强推。`);
  }
}

// ---------- 6. 逐 commit 推送：blob → tree → commit，全 SHA 比对 ----------
// parentTree 基点：远程 head 的 tree（已有远程分支）或**首个领先 commit 的父**的 tree（新分支——
// 父 commit（如 stacked 分支情形的 origin/main head）必须已在远程，其 tree 随之存在；否则 fail-closed）。
let parentTree = null;
let parentSha = remoteHead;
if (remoteHead) {
  parentTree = ghApi('GET', `${REPO_API}/git/commits/${remoteHead}`, {}).tree.sha;
} else {
  // 新分支：首个 commit 的父 = 其 sha^（stacked 场景即基分支 head，如 origin/main head——须已在远程）。
  // parentSha 也要初始化到它——否则 API 建的 commit parents:[]（无父），SHA 必不一致（E2E 实测抓到）。
  const firstSha = ahead[0];
  parentSha = git(['rev-parse', `${firstSha}^`]);
  const r = ghApi('GET', `${REPO_API}/git/commits/${parentSha}`, {});
  if (!r.tree || r.tree.sha !== git(['rev-parse', `${parentSha}^{tree}`])) {
    fail(`新分支 ${branch} 的首个 commit 的父 ${parentSha.slice(0, 7)} 不在远程或 tree 不一致——\n  → stacked 分支须其基分支先合并（PR 顺序），或先推父分支`);
  }
  parentTree = r.tree.sha;
  log(`新分支基点：父 ${parentSha.slice(0, 7)} 的 tree（远程已存在，一致）`);
}
for (const sha of ahead) {
  const rawCommit = git(['cat-file', 'commit', sha], true);
  // 精确字段：tree/parent/author/committer 行 + message（**原样含尾换行**——git 标准 commit 的
  // message 以 \n 结尾，API 按原样存储不增不减；送原样则远程 commit 字节 = 本地 → SHA 一致。
  // 2026-12-07 E2E 实测修正：首版误将尾换行剥掉，SHA 不一致；送原样后 blob/tree/commit 全链一致）
  const treeSha = /^tree ([0-9a-f]+)/m.exec(rawCommit)[1];
  const authorLine = /^author (.+) ([0-9]+) ([+-]\d{4})$/m.exec(rawCommit);
  const committerLine = /^committer (.+) ([0-9]+) ([+-]\d{4})$/m.exec(rawCommit);
  const msg = rawCommit.slice(rawCommit.indexOf('\n\n') + 2);

  // blob：本 commit 相对父 commit 的改动文件（父 = 链上前一个；首个 = sha^，其 tree 已定基点）
  // core.quotepath=false：diff-tree 默认对非 ASCII 路径输出引号+八进制转义（004 T1 删除 21 个
  // 中文名教程 md 时实证触发 trees API 422 GitRPC::BadObjectState）——送原始 UTF-8 path 才与远程树匹配
  const changed = git(['-c', 'core.quotepath=false', 'diff-tree', '-r', '--no-commit-id', parentSha || `${sha}^`, sha, '--']).split('\n').filter(Boolean);
  const treeItems = [];
  for (const line of changed) {
    const [, oldMode, newMode, , , status] = /^:(\d{6}) (\d{6}) ([0-9a-f]+) ([0-9a-f]+) ([A-Z])\t(.*)$/.exec(line) || [];
    const filePath = line.slice(line.indexOf('\t') + 1);
    const mode = newMode !== '000000' ? newMode : oldMode;
    if (status === 'D' || mode === '000000') { treeItems.push({ path: filePath, mode: '100644', type: 'blob', sha: null, removed: true }); continue; }
    const content = git(['cat-file', 'blob', `${sha}:${filePath}`], true); // 对象库内容（非工作树！）——
    // 多 commit 场景：历史 commit 的文件 ≠ 工作树当前内容；必须从对象库按 sha:path 取（E2E 实测抓到）
    const blob = ghApi('POST', `${REPO_API}/git/blobs`, { content: Buffer.from(content, 'utf8').toString('base64'), encoding: 'base64' });
    const localOid = git(['rev-parse', `${sha}:${filePath}`]);
    if (blob.sha !== localOid) fail(`blob SHA 不一致（${filePath}）：本地 ${localOid} / 远程 ${blob.sha}——中止，远端未动 ref`);
    treeItems.push({ path: filePath, mode, type: 'blob', sha: blob.sha });
  }
  // 删除项：base_tree 之上置 sha:null 的删除语义在 trees API 中用不含该项实现——
  // GitHub trees API 对 base_tree 之上"缺失即保留"，删除须显式置 sha:null
  const treeBody = { base_tree: parentTree, tree: treeItems.map(({ removed, ...t }) => (removed ? { path: t.path, mode: t.mode, type: 'blob', sha: null } : t)) };
  const newTree = ghApi('POST', `${REPO_API}/git/trees`, treeBody);
  if (newTree.sha !== treeSha) fail(`tree SHA 不一致：本地 ${treeSha} / 远程 ${newTree.sha}——中止，远端未动 ref`);

  const commitBody = {
    message: msg,
    tree: newTree.sha,
    parents: parentSha ? [parentSha] : [],
    author: { name: authorLine[1].replace(/ <.*$/, ''), email: /^.*<(.+)>$/.exec(authorLine[1])[1], date: isoWithOffset(parseInt(authorLine[2], 10), authorLine[3]) },
    committer: { name: committerLine[1].replace(/ <.*$/, ''), email: /^.*<(.+)>$/.exec(committerLine[1])[1], date: isoWithOffset(parseInt(committerLine[2], 10), committerLine[3]) },
  };
  const newCommit = ghApi('POST', `${REPO_API}/git/commits`, commitBody);
  if (newCommit.sha !== sha) {
    // SHA 不一致 → 一定有字段重建不精确。fail-closed：不动 ref，报告差异。
    fail(`commit SHA 不一致：本地 ${sha} / 远程 ${newCommit.sha}——中止，远端 ref 未动。\n  推断：字段重建与本地字节有差（对照 memory/pitfalls.md github.com 条：message 尾换行/时区偏移格式）`);
  }
  parentSha = sha; parentTree = newTree.sha;
  log(`commit ${sha.slice(0, 7)} 已上传（blob/tree/commit SHA 全一致）`);
}

// ---------- 7. 更新 ref（force:false，服务端拒非 ff）+ 回读校验 ----------
if (remoteHead) {
  ghApi('PATCH', `${REPO_API}/git/refs/heads/${branch}`, { sha: parentSha, force: false });
} else {
  ghApi('POST', `${REPO_API}/git/refs`, { ref: `refs/heads/${branch}`, sha: parentSha });
}
const verify = ghApi('GET', `${REPO_API}/git/ref/heads/${branch}`, undefined);
const finalSha = verify.object && verify.object.sha;
if (finalSha !== parentSha) fail(`回读校验失败：远程 ref 指向 ${finalSha}，预期 ${parentSha}——请 gh api 查看远程状态`);
git(['update-ref', remoteRef, parentSha]);
log(`推送完成：${branch} → ${parentSha.slice(0, 7)}（本地与远程 SHA 完全一致，追踪引用已对齐）`);
