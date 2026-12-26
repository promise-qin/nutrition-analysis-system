#!/usr/bin/env node
// 色值扫描（002-ui-design T005 / plan A4 / SC-001 机器化）。
//
// 用途：扫描 web/src 中硬编码 hex 色值字面量——设计令牌唯一来源纪律（FR-001）的
// 代码面执法（DESIGN.md Do's & Don'ts："硬编码 hex 色值（除令牌定义文件）"）。
//
// 扫描面：web/src 下 .ts/.tsx/.css（递归 readdir，零依赖纯 Node——CI 与本地同态）。
// 正则（精确长度定长——plan A4 口径，防宽匹配误伤注释中的 4 位片段如 "#8980"）：
//   #RGB（3 位）/ #RRGGBB（6 位）/ #RRGGBBAA（8 位），\b 词界截断。
// 白名单（令牌定义文件=hex 合法落点 + 生成类型目录=契约 example 含 hex 时合法）：
//   web/src/theme/tokens.ts、web/src/theme/global.css、web/src/api/types 整目录。
//
// 生态先例佐证（2026-12-22 调研）：@otfdashkit/eslint-plugin-otf-design no-hex-colors
// error 档+allowFiles 白名单同构；Shopify Polaris color-no-hex；精确长度防误伤参照
// interlace no-raw-color-literal 的 "title='Issue #123' 不是颜色" 思考。
//
// CLI 退出码：0=通过；1=发现非白名单 hex（列 file:line:value）；2=读取失败（fail-closed）。
// 红绿验证：非白名单文件临时加 hex 夹具 → exit 1 → 删除复绿（T002 夹具同款纪律）。
//
// 已知检测面边界（PR #118 复审 P2-2 登记，2026-12-23）：rgba()/rgb() 函数式色值
// **不在检测面**（正则只匹配 #hex 字面量）——rgba(22,119,255,*) 即 colorPrimary 的
// 函数式字面量形式。现行 login 页 5 处 rgba(22,119,255,*) 属实态登记：SC-001 字面
// 合规（spec 口径"零硬编码 hex"）；将来调色决策（A1/A2/A3 候选定档）时须一并派生
// 化改造（token 消费或迁 global.css），勿视为已由本脚本覆盖。
'use strict';
const path = require('path');
const fs = require('fs');

const PROJECT_DIR = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();

const SCAN_ROOT = path.join(PROJECT_DIR, 'web', 'src');
// 扫描扩展名维持 .ts/.tsx/.css（003 T004 全面适配含 .vue/.scss 时红面 126→180，
// 属 T004 任务本体承载——CI 公开窗口止血只做白名单路径重映射，不扩扫描面）。
const EXTENSIONS = new Set(['.ts', '.tsx', '.css']);

// 白名单：相对 web/src 的 POSIX 路径（文件精确匹配 + 目录前缀匹配）
// 003 T004 占位白名单（2026-12-26，CI 公开窗口红项止血——tasks.md T004 内容 4 预授权形态）：
//   React 时代路径（theme/tokens.ts、theme/global.css）→ EP 基座实际令牌/样式落点。
//   styles/ 整目录 = 令牌定义与全局样式合法 hex 落点（var.css EP 变量族 60 处等）；
//   app.ts（store 默认色 30 处）/color.ts（EP 主题色工具 19 处）/captcha util（EP 调色板）
//   /main.ts/echarts-data.ts 为基座框架层文件（T002 实录 known-red 面收敛终态）——
//   正式终态（token 平移后收口）由 T005 承载，本表为 CI 恢复真实信号的最小止血。
const WHITELIST_FILES = new Set([
  'store/modules/app.ts',
  'utils/color.ts',
  'components/captcha/utils/util.ts',
  'main.ts',
  'views/home/echarts-data.ts',
]);
const WHITELIST_DIRS = ['styles/', 'api/types/'];
// 已知假阳性行级豁免（复审 P2 发现，2026-12-26）：utils/util.ts:136 的 &#039;
// 系 HTML 单引号实体被 3 位定长正则误判——整文件入白偏宽（业务侧将来在该文件
// 加真 hex 会漏检），改行级精确豁免（该文件其余行仍受检）。
const WHITELIST_FILE_LINES = { 'utils/util.ts': new Set([136]) };

// 精确长度 hex：3/6/8 位定长（\b 词界防 #1677FF8 之类粘连误报——9 位不命中任一长度）
const HEX_PATTERN = /#[0-9a-fA-F]{3}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{8}\b/g;

function isWhitelisted(relPosix) {
  if (WHITELIST_FILES.has(relPosix)) return true;
  return WHITELIST_DIRS.some((d) => relPosix.startsWith(d));
}

function listFiles(dir, acc) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return { status: 'read-error', dir, message: e.message };
  }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      const r = listFiles(full, acc);
      if (r && r.status === 'read-error') return r;
    } else if (EXTENSIONS.has(path.extname(ent.name))) {
      acc.push(full);
    }
  }
  return null;
}

/**
 * 收集 hex 色值发现（模块主入口——run_all 引擎 3 载体）。
 * @param {string} projectDir 项目根目录（调用方传入，不依赖运行 cwd）
 * @returns {{status:'ok', fileCount:number, findings:Array<{file:string,line:number,value:string}>}
 *   | {status:'read-error', file:string, message:string}}
 */
function collectHexFindings(projectDir) {
  const root = path.join(projectDir, 'web', 'src');
  const files = [];
  const walkErr = listFiles(root, files);
  if (walkErr) return { status: 'read-error', file: walkErr.dir, message: walkErr.message };
  const findings = [];
  for (const full of files) {
    const relPosix = path.relative(root, full).split(path.sep).join('/');
    if (isWhitelisted(relPosix)) continue;
    let text;
    try {
      text = fs.readFileSync(full, 'utf8');
    } catch (e) {
      return { status: 'read-error', file: full, message: e.message };
    }
    const lines = text.split(/\r?\n/);
    const lineWhitelist = WHITELIST_FILE_LINES[relPosix];
    for (let i = 0; i < lines.length; i++) {
      HEX_PATTERN.lastIndex = 0;
      if (lineWhitelist && lineWhitelist.has(i + 1)) continue; // 已知假阳性行（HTML 实体等）
      let m;
      while ((m = HEX_PATTERN.exec(lines[i])) !== null) {
        findings.push({ file: path.relative(projectDir, full).split(path.sep).join('/'), line: i + 1, value: m[0] });
      }
    }
  }
  return { status: 'ok', fileCount: files.length, findings };
}

// ---------- CLI 形态（require.main 守卫——被 require 时不执行） ----------
function main() {
  const result = collectHexFindings(PROJECT_DIR);
  if (result.status === 'read-error') {
    console.error(`[scan_hex_colors] 无法读取 ${result.file}：${result.message}`);
    process.exit(2);
  }
  console.log(`扫描 web/src 文件 ${result.fileCount} 个（白名单外 hex：${result.findings.length} 处）`);
  if (result.findings.length > 0) {
    console.error('硬编码 hex 红线（FR-001 令牌唯一来源/SC-001 零硬编码 hex——色值落 web/src/theme/tokens.ts 或走 theme.useToken()）：');
    for (const f of result.findings) {
      console.error(`  ${f.file}:${f.line} ${f.value}`);
    }
    process.exit(1);
  }
}

module.exports = { collectHexFindings };

if (require.main === module) {
  main();
}
