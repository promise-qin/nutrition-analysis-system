#!/usr/bin/env node
/**
 * 文档一致性检查（C1-C6）——治理层漂移的机械守卫。
 * 用途：1) 日常手动运行；2) Stop hook 完成契约调用（--hook 模式）。
 * 设计原则（ADR 001 增补五）：宁可漏报不误报——二元确定性检查设 error，
 * 启发式检查（新鲜度阈值）设 warn；零依赖（Node 标准库），与 hooks 同构。
 * 用法：node checks/doc_consistency.js [--hook]
 *   --hook   Stop hook 模式：stderr 输出修复指引；HARD_BLOCK=true 且有 error 时退出码 2（强制会话继续处理）
 * 退出码：0=通过（可含 warn）；1=有 error（普通模式）；2=有 error 且 HARD_BLOCK（hook 模式）
 */
'use strict';
const fs = require('fs');
const path = require('path');

const PROJECT_DIR = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();
// 阻断档（2026-12-04 观察期零误报后翻转；误报回退：改回 false + pitfalls 登记 + 告知用户）
const HARD_BLOCK = true;
const HOOK_MODE = process.argv.includes('--hook');

const errors = [];
const warnings = [];

function err(file, line, code, msg) {
  errors.push({ file, line, code, msg });
}
function warn(file, line, code, msg) {
  warnings.push({ file, line, code, msg });
}

function readLines(relPath) {
  const abs = path.join(PROJECT_DIR, relPath);
  if (!fs.existsSync(abs)) return null;
  return fs.readFileSync(abs, 'utf8').split(/\r?\n/);
}

// ---------- C1 死路径：核心治理文档中反引号/正文内形如路径的 token ----------
// 只验证高置信 token：以已知目录前缀开头，或形如 x/y 扩展名结尾。宁可漏报不误报。
const C1_DOCS = [
  'README.md',
  'CODEBUDDY.md',
  'docs/context-injection.md',
  'specs/README.md',
  'checks/README.md',
  'plans/README.md',
  'memory/README.md',
  'docs/decisions/README.md',
];
const KNOWN_PREFIXES = [
  '.codebuddy/', 'specs/', 'plans/', 'checks/', 'memory/', 'docs/', 'temp/', 'src/',
  '.specify/', '.github/', 'tests/', 'scripts/',
];
const PATH_TOKEN_RE = /`([^`\n]+)`/g;

function looksLikePath(token) {
  if (token.includes(' ')) return false; // 命令或自然语言，非路径
  if (token.includes('*') || token.startsWith('!')) return false; // glob/否定规则，非单一路径
  // 已知目录前缀开头（含中文文件名）
  if (KNOWN_PREFIXES.some((p) => token.startsWith(p))) return true;
  // 形如 a/b.ext 的相对路径（ext 排除 .md 以外常见文档与代码扩展名或无扩展名目录）
  return /^[.\w\-\/\u4e00-\u9fa5]+\.[A-Za-z0-9]{1,5}$/.test(token) && token.includes('/');
}

function checkDeadPaths() {
  for (const doc of C1_DOCS) {
    const lines = readLines(doc);
    if (!lines) {
      err(doc, 0, 'C1', '核心治理文档本身缺失（目录结构被破坏）');
      continue;
    }
    lines.forEach((text, i) => {
      PATH_TOKEN_RE.lastIndex = 0;
      let m;
      while ((m = PATH_TOKEN_RE.exec(text)) !== null) {
        const token = m[1];
        if (!looksLikePath(token)) continue;
        const abs = path.join(PROJECT_DIR, token);
        if (!fs.existsSync(abs)) err(doc, i + 1, 'C1', `引用路径不存在: ${token}`);
      }
    });
  }
}

// ---------- C2 目录清单一致性：memory/ 实际文件 ↔ README 提及，双向差集 ----------
function checkMemoryList() {
  const memDir = path.join(PROJECT_DIR, 'memory');
  const actual = fs
    .readdirSync(memDir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort();
  const lines = readLines('memory/README.md');
  if (!lines) return; // C1 已报缺失
  const mentioned = new Set();
  lines.forEach((text, i) => {
    const re = /`(\w[\w.\-]*\.md)`/g;
    let m;
    while ((m = re.exec(text)) !== null) mentioned.add({ name: m[1], line: i + 1 });
  });
  const mentionedNames = [...mentioned].map((x) => x.name);
  for (const f of actual) {
    if (!mentionedNames.includes(f)) {
      err('memory/README.md', 0, 'C2', `目录有文件未列入清单: memory/${f}`);
    }
  }
  for (const x of mentioned) {
    if (!actual.includes(x.name)) {
      err('memory/README.md', x.line, 'C2', `清单提及不存在的文件: memory/${x.name}`);
    }
  }
}

// ---------- C3 关键声明断言：治理层“必须存在/必须如此”的显式清单 ----------
function checkAssertions() {
  const D = path.join(PROJECT_DIR, '.codebuddy');
  // 3 条 always 规则存在且 frontmatter 含 alwaysApply: true
  const alwaysRules = ['coding-discipline', 'testing', 'safety'];
  for (const name of alwaysRules) {
    const p = path.join(D, 'rules', `${name}.md`);
    if (!fs.existsSync(p)) {
      err('.codebuddy/rules', 0, 'C3', `always 规则缺失: ${name}.md`);
      continue;
    }
    const head = fs.readFileSync(p, 'utf8').split(/\r?\n/).slice(0, 6).join('\n');
    if (!/alwaysApply:\s*true/.test(head)) {
      err(`.codebuddy/rules/${name}.md`, 0, 'C3', 'frontmatter 缺 alwaysApply: true');
    }
  }
  // 检查脚本与生成器存在（C5 依赖 render_facts；门禁依赖 run_all）
  for (const c of ['doc_consistency.js', 'run_all.js', 'render_facts.js']) {
    if (!fs.existsSync(path.join(PROJECT_DIR, 'checks', c))) {
      err('checks/', 0, 'C3', `检查脚本缺失: ${c}`);
    }
  }
  // session-close skill 存在（收尾交接与悬空待办核对）
  if (!fs.existsSync(path.join(D, 'skills', 'session-close', 'SKILL.md'))) {
    err('.codebuddy/skills/session-close', 0, 'C3', 'session-close SKILL.md 缺失（收尾两清单与交接的承载件）');
  }
  // 注入/门禁 hook 文件存在（双注入 + 信号 + 门禁 + 自保护）
  for (const h of ['inject_context.js', 'remind_core.js', 'post_tool_duty.js', 'commit_gate.js', 'self_guard.js']) {
    if (!fs.existsSync(path.join(D, 'hooks', h))) {
      err('.codebuddy/hooks', 0, 'C3', `hook 文件缺失: ${h}`);
    }
  }
  // settings.json 可解析且含五个 hook 事件
  try {
    const settings = JSON.parse(fs.readFileSync(path.join(D, 'settings.json'), 'utf8'));
    for (const ev of ['SessionStart', 'UserPromptSubmit', 'Stop', 'PostToolUse', 'PreToolUse']) {
      if (!(ev in (settings.hooks || {}))) {
        err('.codebuddy/settings.json', 0, 'C3', `hooks 段缺事件: ${ev}`);
      }
    }
  } catch (e) {
    err('.codebuddy/settings.json', 0, 'C3', `settings.json 不可解析: ${e.message}`);
    return;
  }
  // temp/.gitkeep ∈ git 跟踪；CODEBUDDY.local.md ∉ 跟踪
  const tracked = execGit('ls-files');
  if (tracked !== null) {
    if (!tracked.includes('temp/.gitkeep')) {
      err('temp/.gitkeep', 0, 'C3', 'temp/.gitkeep 未被 git 跟踪（.gitignore 例外规则失效）');
    }
    if (tracked.includes('CODEBUDDY.local.md')) {
      err('.gitignore', 0, 'C3', 'CODEBUDDY.local.md 已被跟踪（secrets 风险：立即评估移除）');
    }
  }
  // secrets/ 目录不存在
  if (fs.existsSync(path.join(PROJECT_DIR, 'secrets'))) {
    err('secrets/', 0, 'C3', 'secrets/ 目录存在（deny 规则的对象不应真实存在）');
  }
}

function execGit(args) {
  try {
    return require('child_process')
      .execSync(`git ${args}`, { cwd: PROJECT_DIR, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] })
      .trim();
  } catch (_) {
    warn('(git)', 0, 'C3', 'git 不可用，跳过跟踪状态断言');
    return null;
  }
}

// ---------- C4 新鲜度：活文档缺 last_reviewed → error；日期距今 >90 天 → warn ----------
// 2026-12-07 重构（ADR 001 增补九）：此前 5 个文件逐一手写检查（枚举=散文事实镜像，漏了 19 个活文档
// 全绿照样过时）。改为统一活文档集（与 C6 共用 collectLiveDocs）+ 缺失即 error。
// 日期锚兼容三种位置：Markdown 引用行 / YAML frontmatter / `#` 注释（.env.example）。
function parseDate(str) {
  if (!str) return null;
  const m = String(str).match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
function daysSince(d) {
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}
const FRESHNESS_DAYS = 90;
const REVIEWED_RE = /^[^A-Za-z]*last_reviewed:?\s*\**\s*(\d{4}-\d{2}-\d{2})/im;
// C4 活文档集：C6 的 collectLiveDocs() + 两份纯知识活文档
function freshnessDocs() {
  return [...collectLiveDocs(), 'memory/open-facts.md', 'docs/ecosystem-index.md'];
}

function checkFreshness() {
  // 1) 活文档集：缺 last_reviewed → error；>FRESHNESS_DAYS → warn
  for (const doc of freshnessDocs()) {
    const lines = readLines(doc);
    if (!lines) continue; // C1 已报缺失
    const text = lines.join('\n');
    const m = text.match(REVIEWED_RE);
    if (!m) {
      err(doc, 1, 'C4', `活文档缺 last_reviewed（活文档集=${freshnessDocs().length} 个，统一要求）——补一行 \`last_reviewed: YYYY-MM-DD\`（Markdown 用引用行/blockquote，规则用 frontmatter，.env.example 用 # 注释）`);
      continue;
    }
    const d = parseDate(m[1]);
    if (d && daysSince(d) > FRESHNESS_DAYS) {
      warn(doc, 1, 'C4', `last_reviewed 距今 ${daysSince(d)} 天（>${FRESHNESS_DAYS}），需复审`);
    }
  }
  // 2) 宪法 LAST_AMENDED_DATE（独立日期锚，不在活文档集）
  const con = readLines('constitution.md');
  if (con) {
    const line = con.find((t) => t.startsWith('**LAST_AMENDED_DATE**'));
    const d = parseDate(line);
    if (d && daysSince(d) > FRESHNESS_DAYS) {
      warn('constitution.md', 1, 'C4', `LAST_AMENDED_DATE 距今 ${daysSince(d)} 天（>${FRESHNESS_DAYS}），需复审`);
    }
  }
  // 3) CHANGELOG 最新日期（append-only，只看最新条目）
  const ch = readLines('CHANGELOG.md');
  if (ch) {
    const dates = ch.map(parseDate).filter(Boolean);
    if (dates.length) {
      const latest = Math.max(...dates.map((d) => d.getTime()));
      const days = daysSince(new Date(latest));
      if (days > FRESHNESS_DAYS) {
        warn('CHANGELOG.md', 1, 'C4', `最新条目距今 ${days} 天（>${FRESHNESS_DAYS}），需补记`);
      }
    }
  }
}

// ---------- C5 事实镜像货币性（调用 render_facts 干跑逻辑——忘更新事实镜像即红） ----------
function checkFactMirrors() {
  const rf = path.join(PROJECT_DIR, 'checks', 'render_facts.js');
  if (!fs.existsSync(rf)) {
    err('checks/render_facts.js', 0, 'C5', '事实镜像生成器缺失');
    return;
  }
  try {
    // render_facts 无参数模式：漂移时 exit 1 且 stderr 列出文件
      require('child_process').execSync(`node "${rf}"`, {
      cwd: PROJECT_DIR, encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (e) {
    const out = `${e.stdout || ''}\n${e.stderr || ''}`;
    for (const line of out.split(/\r?\n/)) {
      const m = line.match(/事实镜像过时: (\S+)（/);
      if (m) err(m[1], 0, 'C5', '事实镜像过时——结构化事实已变，跑 `node checks/render_facts.js --write` 或手改');
    }
    if (!errors.some((x) => x.code === 'C5')) {
      err('checks/render_facts.js', 0, 'C5', `生成器异常：${out.split('\n')[0] || 'unknown'}`);
    }
  }
}

// ---------- C6 事实引用一致性：[fact:id] 标记 ↔ memory/open-facts.md 登记表 ----------
// 机制（ADR 001 增补九）：文档引用待定事实一律写标记，不写"待 X 后 Y"散文；决策落地时本检查
// 顺标记找出所有引用者。两条确定性规则：①标记 id 不在登记表 → error；②标记所在行含悬空词
// 而登记表状态为 decided → error（决策已落地但引用者仍说"待拍板"）。
const OPEN_FACTS_FILE = 'memory/open-facts.md';
// 悬空词：标记行含"待"即悬空（"待 X 实建/填/启动/拍板…"都是挂起态承诺——首版只匹配"待定/待拍板"
// 漏掉了"待 000-scaffolding 实建"这一真实用法，探针用"待拍板"恰好命中而掩盖，2026-12-07 实战模拟抓到）。
// decided 事实的合规引用是"见 ADR-002 [fact:x]"，不含"待"字，故宽匹配不误报。
const DANGLING_RE = /待/;
function collectLiveDocs() {
  const docs = [...new Set([...C1_DOCS, '.env.example'])];
  const rulesDir = path.join(PROJECT_DIR, '.codebuddy', 'rules');
  if (fs.existsSync(rulesDir)) {
    for (const f of fs.readdirSync(rulesDir).filter((x) => x.endsWith('.md')).sort()) docs.push(`.codebuddy/rules/${f}`);
  }
  const tplDir = path.join(PROJECT_DIR, 'specs', '_templates');
  if (fs.existsSync(tplDir)) {
    for (const f of fs.readdirSync(tplDir).filter((x) => x.endsWith('.md')).sort()) docs.push(`specs/_templates/${f}`);
  }
  return docs;
}
function parseOpenFacts() {
  const lines = readLines(OPEN_FACTS_FILE);
  if (!lines) return null;
  const facts = new Map();
  for (const t of lines) {
    const m = t.match(/^\|\s*([a-z0-9\-]+)\s*\|\s*[^|]+\|\s*(open|decided)\s*\|/);
    if (m) facts.set(m[1], m[2]);
  }
  return facts;
}
function checkFactRefs() {
  const facts = parseOpenFacts();
  if (!facts) {
    err(OPEN_FACTS_FILE, 0, 'C6', '待定事实登记表缺失（memory/open-facts.md）——[fact:id] 标记无锚点');
    return;
  }
  const docs = collectLiveDocs();
  let refCount = 0;
  for (const doc of docs) {
    const lines = readLines(doc);
    if (!lines) continue;
    lines.forEach((text, i) => {
      const re = /\[fact:([a-z0-9\-]+)\]/g;
      let m;
      while ((m = re.exec(text)) !== null) {
        refCount++;
        const id = m[1];
        if (id === 'id') continue; // 语法示例字面量 [fact:id]（文档解释标记语法时出现），非真实引用
        if (!facts.has(id)) {
          err(doc, i + 1, 'C6', `[fact:${id}] 不在登记表——到 memory/open-facts.md 登记，或修正 id`);
          continue;
        }
        if (facts.get(id) === 'decided' && DANGLING_RE.test(text)) {
          err(doc, i + 1, 'C6', `[fact:${id}] 已 decided，但本行仍含悬空词（待拍板/未定…）——改为指向决策落点`);
        }
      }
    });
  }
  return refCount;
}

// ---------- 汇总输出 ----------
function main() {
  checkDeadPaths();
  checkMemoryList();
  checkAssertions();
  checkFreshness();
  checkFactMirrors();
  checkFactRefs();

  const nErr = errors.length;
  const nWarn = warnings.length;

  if (!HOOK_MODE) {
    if (nWarn > 0) {
      console.log('警告:');
      for (const w of warnings) console.log(`  ${w.file}:${w.line} [${w.code}] ${w.msg}`);
    }
    if (nErr > 0) {
      console.log('错误:');
      for (const e of errors) console.log(`  ${e.file}:${e.line} [${e.code}] ${e.msg}`);
      console.error(`doc_consistency: ${nErr} error(s), ${nWarn} warning(s)`);
      process.exit(1);
    }
    console.log(`doc_consistency: 通过（${nWarn} warning(s)）`);
    process.exit(0);
  }

  // --hook 模式（Stop hook）：诊断走 stderr（stdout 留给 hook 协议；本脚本不注入上下文）
  if (nErr + nWarn > 0) {
    process.stderr.write('[doc_consistency] 发现治理文档漂移：\n');
    for (const e of errors) process.stderr.write(`  ERROR ${e.file}:${e.line} [${e.code}] ${e.msg}\n`);
    for (const w of warnings) process.stderr.write(`  WARN  ${w.file}:${w.line} [${w.code}] ${w.msg}\n`);
    process.stderr.write('[doc_consistency] 处理：修复漂移后收工；HARD_BLOCK=' + HARD_BLOCK + '（' + (HARD_BLOCK ? '阻断' : '观察期，不阻断') + '）。\n');
    process.stderr.write('[doc_consistency] 收尾自检（悬空待办）：对话中承诺的待办是否已登记 pending-rules 任务待办区？最终回复是否含 Left undone / Decisions for you 两清单（coding-discipline 第 9 条）？\n');
  } else {
    process.stderr.write('[doc_consistency] 通过（0 error, 0 warning）\n');
  }
  process.stderr.write(`[doc_consistency] HARD_BLOCK=${HARD_BLOCK}\n`);
  process.exit(HARD_BLOCK && nErr > 0 ? 2 : 0);
}

main();
