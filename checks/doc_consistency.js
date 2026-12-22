#!/usr/bin/env node
/**
 * 文档一致性检查（C1-C13）——治理层漂移的机械守卫。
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
  // 检查脚本与生成器存在（C5 依赖 render_facts；门禁依赖 run_all；C8 依赖 prop_name_scan）
  for (const c of ['doc_consistency.js', 'run_all.js', 'render_facts.js', 'prop_name_scan.js']) {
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

function execGit(args, caller) {
  try {
    return require('child_process')
      .execSync(`git ${args}`, { cwd: PROJECT_DIR, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024 })
      .trim();
  } catch (_) {
    const known = caller || 'C3';
    warn('(git)', 0, known, 'git 不可用，跳过依赖 git 历史的检查（C3 跟踪断言/C4b 日期/C7 地图比对）');
    return null;
  }
}

// ---------- C4 新鲜度：活文档缺 last_reviewed → error；日期距今 >90 天 → warn ----------
// 2026-12-07 重构（ADR 001 增补九）：此前 5 个文件逐一手写检查（枚举=散文事实镜像，漏了 19 个活文档
// 全绿照样过时）。改为统一活文档集（与 C6 共用 collectLiveDocs）+ 缺失即 error。
// 日期锚兼容三种位置：Markdown 引用行 / YAML frontmatter / `#` 注释（.env.example）。
// C4b 日期滞后启发式（2026-12-12 实装，pending-rules #8 ②）：last_reviewed 落后于文件最后
// 内容提交日（凌晨口径：+08 墙钟 08:00 前合入算前一日）或晚于今天 → warn。启发式不阻断。
// 已知简化：未剥离"只改日期的提交"（业界共识口径，但逐提交 diff 超出 Stop hook 10s 预算）——
// 本仓纯日期 bump 通常与内容同 commit，误报面留观察期验证。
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

// C4b：git 全历史单次批量取回，构建「文件 → 最后内容提交日（+08 墙钟，凌晨口径）」映射。
// 用 committer date（%cI）：本仓 PR squash 场景下 committer date=合入时刻，正确反映内容何时进 main。
// 测试注入：环境变量 DOC_CONSISTENCY_TODAY=YYYY-MM-DD 固定"今天"（红绿验证可重复）。
// -c core.quotepath=false：关 git 对非 ASCII 路径的引号转义（中文目录名会变成 "xxx" 带引号形态）。
function gitLastCommitDates() {
  const out = execGit('-c core.quotepath=false log --name-only --format=__COMMIT__%cI', 'C4b');
  if (out === null) return null;
  const map = new Map();
  const blocks = out.split('__COMMIT__').slice(1);
  for (const block of blocks) {
    const nl = block.indexOf('\n');
    if (nl === -1) continue;
    const iso = block.slice(0, nl).trim();
    const files = block.slice(nl + 1).split(/\r?\n/);
    for (const f of files) {
      const t = f.trim();
      if (!t) continue;
      if (!map.has(t)) map.set(t, effectiveDate(iso)); // git log 从新到旧，首次出现即最后提交
    }
  }
  return map;
}
// 凌晨口径（2026-12-12 用户拍板）：ISO 时间归一到 +08 墙钟；墙钟时刻 <08:00 算前一日。
function effectiveDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const local = new Date(d.getTime() + 8 * 3600 * 1000); // 归一 +08（无论本机时区）
  let day = local.toISOString().slice(0, 10);
  if (local.getUTCHours() < 8) {
    const prev = new Date(local.getTime() - 86400000);
    day = prev.toISOString().slice(0, 10);
  }
  return day;
}
function todayStr() {
  const t = process.env.DOC_CONSISTENCY_TODAY;
  if (t && /^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const now = new Date(Date.now() + 8 * 3600 * 1000);
  return now.toISOString().slice(0, 10);
}

// ---------- C13 暂存区活文档 bump 检查（2026-12-22 实装，PR #63/#85/#102/#105 四次同型根治） ----------
// 不变量：活文档有暂存内容改动 ⇒ last_reviewed 行也必须有暂存改动（两版本不同）。
// 事故形态：render_facts --write 再生 GOV-FACTS（机器写内容）→ add 提交但忘 bump last_reviewed
// → C4b 只看已提交历史（提交前是盲区）→ 合并后才发现"0 warning"宣称失实。
// 视角=仅暂存区（git diff --cached）：精准对齐事故形态（四次都是 add 了再生后的 README），
// 天然避开部分提交误挡（工作区未暂存改动不属本次 commit，不查）。
// 二元确定性 → error（commit 门禁 deny + Stop hook exit 2 强制处理）。
// git 不可用（CI 浅克隆等）→ warn fail-open（C4b/C8 同先例）；新文件（HEAD 无版本）不查（C4 缺失检查已覆盖）。
// 已知代价：wip 存档点提交半成品活文档会被挡——顺手 bump 一行即过（wip 本不进 main）。
function stagedLastReviewedDiffers(file) {
  // 暂存版 vs HEAD 版 last_reviewed 行（整行比对——行内容即"日期+叙事"，任何改动都算 bump）。
  // 引号形态注意（Windows 实测）：`HEAD:"file"` 会被 MSYS 路径转换改写成 HEAD:/file/（status 128）——
  // 用整体引号 "HEAD:file" 或无引号形态；暂存区引用 `:file` 同理。
  const staged = execGit(`-c core.quotepath=false show ":${file}"`, 'C13');
  if (staged === null) return true; // git 异常按已 bump 处理（fail-open 由外层 warn 承载）
  const head = execGit(`-c core.quotepath=false show "HEAD:${file}"`, 'C13');
  if (head === null) return true;
  const stagedLine = staged.split(/\r?\n/).find((l) => REVIEWED_RE.test(l)) || '';
  const headLine = head.split(/\r?\n/).find((l) => REVIEWED_RE.test(l)) || '';
  return stagedLine !== headLine;
}
function checkLiveDocBumpPending() {
  const staged = execGit('-c core.quotepath=false diff --cached --name-only', 'C13');
  if (staged === null) return; // git 不可用——execGit 已 warn（fail-open）
  const stagedFiles = new Set(staged.split(/\r?\n/).map((l) => l.trim()).filter(Boolean));
  const live = new Set(freshnessDocs());
  for (const file of stagedFiles) {
    if (!live.has(file)) continue;
    // 新文件（HEAD 无此文件）不查——last_reviewed 缺失由 C4 error 覆盖
    let existsInHead = true;
    try {
      require('child_process').execSync(`git cat-file -e "HEAD:${file}"`, {
        cwd: PROJECT_DIR, encoding: 'utf8', stdio: ['ignore', 'ignore', 'ignore'],
      });
    } catch (_) { existsInHead = false; }
    if (!existsInHead) continue;
    if (!stagedLastReviewedDiffers(file)) {
      err(file, 1, 'C13', '活文档有暂存内容改动但 last_reviewed 未 bump——commit 前 bump 日期（4 次同型事故根治，PR #63/#85/#102/#105）');
    }
  }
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
  // 1b) C4b 日期滞后启发式：last_reviewed < 文件最后内容提交日 → warn；> 今天 → warn
  const gitDates = gitLastCommitDates();
  if (gitDates !== null) {
    const today = todayStr();
    const docs4b = [...new Set([...freshnessDocs(), ...specTripletDocs()])];
    for (const doc of docs4b) {
      const gitDay = gitDates.get(doc);
      if (!gitDay) continue; // git 历史无该文件（新增/未跟踪）→ 不报
      const lines = readLines(doc);
      if (!lines) continue;
      const m = lines.join('\n').match(REVIEWED_RE);
      if (!m) continue; // 缺失已由 C4 主检查报 error
      const reviewed = m[1];
      if (reviewed > today) {
        warn(doc, 1, 'C4b', `last_reviewed=${reviewed} 晚于今天 ${today}（未来日期，笔误嫌疑——pitfalls 2026-12-11 T4 同型）`);
      } else if (reviewed < gitDay) {
        warn(doc, 1, 'C4b', `last_reviewed=${reviewed} 落后于最后提交日 ${gitDay}（内容变更后忘 bump——补复审日期）`);
      }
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

// C4b 辅助：specs/*/ 三件套（spec/plan/tasks）——高频编辑区（T4 笔误即发生在 tasks.md）
function specTripletDocs() {
  const specsDir = path.join(PROJECT_DIR, 'specs');
  const out = [];
  if (!fs.existsSync(specsDir)) return out;
  for (const d of fs.readdirSync(specsDir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === '_templates') continue;
    for (const f of ['spec.md', 'plan.md', 'tasks.md']) {
      if (fs.existsSync(path.join(specsDir, d.name, f))) out.push(`specs/${d.name}/${f}`);
    }
  }
  return out;
}

// ---------- C7 目录地图反向比对：git 顶层实态 − README 树/CODEBUDDY 地图记载 → warn ----------
// 2026-12-12 实装（pending-rules #8 相关，第五轮审计反向盲区）：C1 只查死路径（文档写了
// 路径不存在），本检查补反向缺口（实态新增目录/文件但两份地图漏列——memory/ 行漏了整个
// 项目周期、.github/ 行 CODEBUDDY 漏列的实证）。
// 档位：warn 观察期（同 2026-12-04 HARD_BLOCK 先例）；零误报后升 error（改本函数内 warn→err
// 一行 + CHANGELOG 登记）。单向反向：正向死路径由 C1 反引号 token 覆盖（地图散文非反引号
// 形态不扫，局限如实声明）。
// 实态来源：git ls-files（含已暂存——新目录 git add 后即被拦，提交新目录必须同 commit 带
// 地图行；未跟踪 WIP 目录不误报）。
const C7_EXEMPT = new Set([
  '.git', // 文档性占位（ls-files 永不列出，纯语义完备）
  '.gitignore', '.gitattributes', '.editorconfig', // VCS/编辑器配置件
  // 以下三项为防御位：均 gitignore 不入 ls-files；若意外被跟踪属安全事件，由 C3
  // 的 tracked.includes('CODEBUDDY.local.md') 类断言兜底（本检查不重复报警）
  'CODEBUDDY.local.md', 'HANDOFF.md',
  'README.md', // 树不列自身（惯例）
  'LICENSE', 'CHANGELOG.md', // 工具约定名由 CODEBUDDY §5 承载，不属结构导航
]);
function parseReadmeTreeTopEntries() {
  const lines = readLines('README.md');
  if (!lines) return new Set();
  const entries = new Set();
  let inTree = false;
  let fence = 0; // 0=未进树；1=已过开始围栏；2=过结束围栏（停）
  for (const text of lines) {
    if (/^##\s*规范结构/.test(text)) { inTree = true; continue; }
    if (!inTree) continue;
    if (text.startsWith('```')) {
      fence++;
      if (fence >= 2) break; // 结束围栏
      continue; // 开始围栏
    }
    const m = text.match(/^([.\w\-\/\u4e00-\u9fa5]+)/); // 行首 token（路径形态）
    if (m) {
      const first = m[1].split('/')[0];
      if (first) entries.add(first);
    }
  }
  return entries;
}
function parseCodebuddyMapTopEntries() {
  const lines = readLines('CODEBUDDY.md');
  if (!lines) return new Set();
  const entries = new Set();
  let inComment = false;
  for (const text of lines) {
    if (/^##\s*2\.\s*目录地图/.test(text)) { inComment = true; continue; }
    if (inComment && text.trim().startsWith('|') && !/^\|\s*(路径|---)/.test(text.replace(/\s+/g, ' '))) {
      // 表格行 `| 路径 | 用途 | … |`——取首列斜杠首段
      const cell = text.split('|')[1] || '';
      const token = cell.trim().split(' ')[0].split('/')[0]; // 复合行（.codebuddy/hooks/ + settings.json）取首段
      if (token && !/^[-:]*$/.test(token)) entries.add(token);
    }
    // 结束符内联在表格行尾（`| … | -->`），独立行检测永不命中——用行尾正则
    if (inComment && /-->\s*$/.test(text)) break;
  }
  return entries;
}
function checkDirMap() {
  const tracked = execGit('-c core.quotepath=false ls-files', 'C7');
  if (tracked === null) return; // git 不可用已由 execGit 降级 warn
  const actual = new Set();
  for (const line of tracked.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    const first = t.split('/')[0];
    if (first) actual.add(first);
  }
  const documented = new Set([
    ...parseReadmeTreeTopEntries(),
    ...parseCodebuddyMapTopEntries(),
  ]);
  for (const entry of actual) {
    if (C7_EXEMPT.has(entry)) continue;
    if (!documented.has(entry)) {
      warn('README.md', 0, 'C7', `顶层条目「${entry}」未入目录地图（README 规范结构树/CODEBUDDY §2）——新目录需同 commit 带地图行；若属豁免件，加进 doc_consistency.js C7_EXEMPT 并注明理由`);
    }
  }
}

// ---------- C8 禁改名注解（自建代码）：prop_name_scan 模块复用（T19③ 入链，2026-12-14 用户拍板） ----------
// error 档（T19 红绿实录已完成等价观察期，纯二元确定性——ADR 001 增补五"二元确定性设 error"）；
// git 历史不可用（CI 浅克隆 fetch-depth:1 下 git diff 锚点抛错属预期）→ warn fail-open（C4b 在 CI fail-open 同先例）。
// 形态：require 模块（单进程单退出码，ESLint 规则聚合同型）——prop_name_scan.js 另保留 CLI 独立形态。
// require 放函数体内（非模块顶层）：C3 存在性断言先跑，文件缺失时 C3 先报而非本模块加载即崩裸栈（复审 P2-2 修复）。
function checkRenameAnnotations() {
  let propNameScan;
  try {
    propNameScan = require('./prop_name_scan.js');
  } catch (_) {
    // 理论不可达（C3 已断言存在且先跑）；兜底防路径形态异常
    err('checks/prop_name_scan.js', 0, 'C8', '扫描器模块加载失败，请人工核查');
    return;
  }
  if (!propNameScan || typeof propNameScan.collectRenameFindings !== 'function') {
    // 防导出形态被改（collectRenameFindings 不可调用）裸栈崩溃
    err('checks/prop_name_scan.js', 0, 'C8', '扫描器模块损坏（collectRenameFindings 不可调用），请人工核查');
    return;
  }
  const result = propNameScan.collectRenameFindings(PROJECT_DIR);
  if (result.status === 'git-unavailable') {
    warn('(git)', 0, 'C8', 'git 历史不可用（CI 浅克隆或 git 异常），跳过自建代码改名注解扫描');
    return;
  }
  if (result.status === 'empty-list') {
    err('checks/prop_name_scan.js', 0, 'C8', `自建 Java 文件清单为空——T1 锚点 ${propNameScan.T1_SQUASH_COMMIT} 失效（subtree 重构后需更新 T1_SQUASH_COMMIT）或配置错误`);
    return;
  }
  if (result.status === 'read-error') {
    err(result.file, 0, 'C8', `无法读取：${result.message}`);
    return;
  }
  for (const f of result.findings) {
    err(f.file, f.line, 'C8', `@${f.annotation}("${f.name}") 改名字段 ${f.fieldName}（序列化名≠字段名——plan C 坑 3，三端契约漂移源）`);
  }
}

// ---------- C9 EARS 句式（spec 验收标准）：六句型定式/一行一"系统应"/句型多样性 ----------
// 待办 #4 收口（2026-12-14 分流转正，触发已满足：000 spec.md 即首个校准对象——Approved 且 EARS 合规）。
// 依据 EARS 官方句型（Mavin 2009 五句型 + 组合=仓内六句型速查表，specs/_templates/spec.md:53）：
//   事件驱动（当…时，系统应）/ 状态驱动（当系统处于…期间，系统应）/ 可选特性（若启用…，系统应）/
//   异常（若…，系统应）/ 复合条件（若…且…，系统应）/ 无条件基线（系统应）
// 三条二元确定性规则（error）：①含"系统应"的 FR 行必须匹配六句型定式之一；②一行一"系统应"；
// ③全 spec 句型多样性 ≥2（防全是 WHEN 单句型）；④零 EARS 行=断言空转 fail-closed。
// 范围：specs/*/spec.md 功能需求节（_templates 模板豁免——示例行非真需求）。
// C9d 范围决策（pending-rules #4 原文"响应可测性锚点"）：经 000 spec.md（Approved）逐行校准，
// 半数合规行无机械锚定词（"构建成功/页面可访问"类）——可测性检查无法不误报地机械化，
// 按判据三问归指令层承载（模板注释"可测性纪律"段已锚定），本检查不实现（登记不静默缺漏）。
// EARS 行规范化：剥粗体星号、行首空白与列表标记（- / 父行编号前缀），统一成句首形态后匹配。
// 覆盖父行（- **FR-001**…：**当**…）与子行（  - **当**…）两种缩进。
function normalizeEarsLine(text) {
  return text
    .replace(/\*\*/g, '')              // 剥粗体
    .replace(/^[\s>]*[-*]\s*/, '')     // 剥行首引用/列表标记（父行与缩进子行）
    .replace(/^[\s>]+/, '')            // 剥残留缩进
    .trim();
}
const EARS_PATTERNS = [
  // 事件驱动：当 <触发> 时/后，系统应 <响应>（收尾词含"后"——FR-005"当…且…后，系统应"复合触发形态，005 校准实证）
  { type: '事件驱动', re: /^(?:[A-Z]{2}-\d+[（(][^）)]*[）)]?[：:]?\s*)?当.+[时后][，,]\s*系统应/ },
  // 状态驱动：当系统处于 <状态> 期间，系统应
  { type: '状态驱动', re: /当系统处于.+期间[，,]\s*系统应/ },
  // 可选特性：若启用 <开关/角色>，系统应
  { type: '可选特性', re: /若启用.+[，,]\s*系统应/ },
  // 复合条件：若 <条件> 且 <条件>，系统应（先于异常判——"且"是复合标志）
  { type: '复合条件', re: /^(?:[A-Z]{2}-\d+[（(][^）)]*[）)]?[：:]?\s*)?若.+.+且.+[，,]\s*系统应/ },
  // 异常：若 <异常条件>，系统应（非"若启用"、非含"且"的纯异常形态）
  { type: '异常', re: /^(?:[A-Z]{2}-\d+[（(][^）)]*[）)]?[：:]?\s*)?若(?!启用)[^，,]*[，,]\s*系统应/ },
  // 无条件基线：系统应 <要求>（句首即系统应——含 FR 前缀形态）
  { type: '无条件基线', re: /^(?:[A-Z]{2}-\d+[（(][^）)]*[）)]?[：:]?\s*)?系统应/ },
];
function checkEarsSyntax() {
  const specsDir = path.join(PROJECT_DIR, 'specs');
  if (!fs.existsSync(specsDir)) return; // C1 已报目录缺失
  const specFiles = [];
  for (const d of fs.readdirSync(specsDir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === '_templates') continue;
    const p = path.join(specsDir, d.name, 'spec.md');
    if (fs.existsSync(p)) specFiles.push(`specs/${d.name}/spec.md`);
  }
  if (specFiles.length === 0) return; // 无 spec 文件不检查（C1 兜底目录结构）
  for (const spec of specFiles) {
    const lines = readLines(spec);
    if (!lines) continue;
    // 只扫"功能需求"节至下一 ## 节（该节外"系统应"是散文引用非需求行）
    let inFR = false;
    let earsLines = 0;
    const seenTypes = new Set();
    lines.forEach((text, i) => {
      if (/^##\s*功能需求/.test(text)) { inFR = true; return; }
      if (inFR && /^##\s/.test(text)) { inFR = false; return; }
      if (!inFR || !text.includes('系统应')) return;
      // 需求行=非注释非空；含"系统应"即纳入 EARS 校验
      const trimmed = text.trim();
      if (!trimmed || trimmed.startsWith('<!--') || trimmed.startsWith('|')) return;
      earsLines++;
      // ② 一行一"系统应"（出现≥2次即违规——000 评审曾抓出并拆行的同款纪律）
      if ((text.match(/系统应/g) || []).length > 1) {
        err(spec, i + 1, 'C9', `一行两处"系统应"——拆子行（EARS 纪律：一行一需求）`);
        return;
      }
      // ① 六句型定式命中（规范化剥星号/列表标记/FR 前缀后按句首匹配）
      const normalized = normalizeEarsLine(text);
      const matched = EARS_PATTERNS.filter((p) => p.re.test(normalized));
      if (matched.length === 0) {
        err(spec, i + 1, 'C9', `含"系统应"的行不匹配 EARS 六句型定式（当…时/当系统处于…期间/若启用/若…/若…且…/基线）——改写或拆分（速查表见 specs/_templates/spec.md）`);
      } else {
        for (const m of matched) seenTypes.add(m.type);
      }
    });
    // ④ 零 EARS 行=断言空转（spec 有功能需求节却无 EARS 行）
    if (earsLines === 0) {
      const hasFRSection = lines.some((t) => /^##\s*功能需求/.test(t));
      if (hasFRSection) {
        err(spec, 0, 'C9', '功能需求节存在但零 EARS 行——断言空转 fail-closed（验收标准须用六句型定式）');
      }
    } else if (seenTypes.size < 2) {
      // ③ 句型多样性 ≥2
      err(spec, 0, 'C9', `EARS 句型多样性不足（仅 ${seenTypes.size} 种 <2）——单句型全量易遗漏异常/状态路径（模板纪律：至少覆盖 2 种）`);
    }
  }
}

// ---------- C10 doc-map 代码级触发映射：改码未触关联治理文档 → warn 提醒 ----------
// 待办 #6 收口（触发已满足：server/ web/ 自建源码已存在）。档位 warn（提醒非阻断——改码是否真需改文档
// 属判断层，机器只负责提醒"可能漏了"；commit_gate --gate 透传/Stop hook 自动生效，零新接线）。
// 扫描面：工作区+暂存 diff（git status --porcelain 含未跟踪——PR 未成型时的真实改动面）。
const DOC_MAP = [
  { glob: 'server/**/*.java', doc: 'server/UPSTREAM.md', note: 'vendored 树内改动须登记修改摘要' },
  { glob: /server\/.*Controller.*\.java$|server\/.*vo\/.*\.java$/, doc: 'server/docs/openapi.json', note: '接口/VO 改动须跑契约导出（openapi.write=true）同步黄金文件' },
  { glob: 'web/package.json', doc: 'CODEBUDDY.md', note: '依赖/脚本变更可能需同步 §3 命令表' },
  { glob: /web\/src\/.*/, doc: null, note: null }, // web/src 无强关联文档（纯提醒豁免占位——不产生提醒）
  { glob: 'checks/*.js', doc: 'checks/README.md', note: '检查脚本变更须同步 README 检查表与 C 系列说明' },
  { glob: 'checks/render_facts.js', doc: 'README.md', note: '事实镜像模板变更须 --write 再生成 GOV-FACTS' },
  { glob: '.codebuddy/hooks/*.js', doc: 'docs/context-injection.md', note: 'hook 变更须同步注入说明 hook 表' },
];
// glob→前缀匹配：把目录段前的通配符剥掉（'checks/*.js'→'checks/'、'server/**/*.java'→'server/'）。
// 提醒粒度按目录前缀足够（精确到文件名的 glob 语义对"提醒"过严——同目录源码即提示评估）。
function globToPrefix(glob) {
  const star = glob.indexOf('*');
  return star === -1 ? glob : glob.slice(0, star);
}
// porcelain 行→路径：**逐行 trim** 后按状态码与路径间首个空格切分。
// 陷阱（复审 P1-2 亲验实录）：execGit 的整体 trim 只剥第一行行首空格，第 2 行起 ' M path'
// 行首空格保留——indexOf(' ') 返回 0，slice 把状态码 'M' 混入路径（多文件未暂存即触发，
// 单文件探针恰好被整体 trim 掩盖）；per-line trim 后两种状态码宽度（'M'/'??'）统一可切。
function porcelainPath(line) {
  const t = line.trim();
  if (!t) return null;
  const sp = t.indexOf(' ');
  if (sp === -1) return null;
  const file = t.slice(sp + 1).trim().replace(/^"|"$/g, '');
  return file || null;
}
function checkDocMap() {
  const status = execGit('-c core.quotepath=false status --porcelain', 'C10');
  if (status === null) return; // git 不可用已降级 warn
  const statusLines = status.split(/\r?\n/);
  const changed = new Map(); // doc → [来源文件...]（**全收集不 break**——复审 P1-1 修复：
  // 一个源文件可关联多文档，Controller/VO 改动应同时提醒 UPSTREAM（vendored 摘要）与
  // openapi.json（契约同步），break 首中即停会令后位规则永久死配置）
  for (const line of statusLines) {
    const file = porcelainPath(line);
    if (!file) continue;
    for (const m of DOC_MAP) {
      if (m.doc === null) continue; // 豁免占位（web/src）——不产生提醒
      const hit = typeof m.glob === 'string' ? file.startsWith(globToPrefix(m.glob)) : m.glob.test(file);
      if (hit) {
        if (!changed.has(m.doc)) changed.set(m.doc, []);
        changed.get(m.doc).push(file);
      }
    }
  }
  if (changed.size === 0) return;
  for (const [doc, srcs] of changed) {
    const note = DOC_MAP.find((m) => m.doc === doc);
    // doc 自身也在改动集=已同步；否则提醒（doc 未跟踪或不存在同样视为未触——新建也是触）
    const docChanged = statusLines.some((l) => {
      const f = porcelainPath(l);
      return f !== null && (f === doc || f.startsWith(doc + '/'));
    });
    if (!docChanged) {
      warn(doc, 0, 'C10', `改码未触关联文档（${srcs.slice(0, 3).join('、')}${srcs.length > 3 ? ' 等' : ''}）——${note ? note.note : '评估是否需同步'}；确无关请在 commit 中说明`);
    }
  }
}

// ---------- C11 计数类事实双向比对：登记清单 ↔ 实态（漂移即红） ----------
// 待办 #15① 收口（12-08 审计"计数漂移三批实证"机器化）。两条二元确定性比对（error）：
// ① ADR 清单：docs/decisions/README.md "现有"行枚举 ↔ docs/decisions/*.md 实态；
// ② 准则计数：CODEBUDDY §4.2 "agent 工作流 11 条" ↔ coding-discipline.md §5 实际条数。
// specs 相位结构化归 render_facts 模板（C5 守护），本检查不重复。
function checkCountFacts() {
  // ① ADR 清单
  const adDir = path.join(PROJECT_DIR, 'docs', 'decisions');
  const actual = fs.existsSync(adDir)
    ? fs.readdirSync(adDir).filter((f) => /^\d{3}-/.test(f)).sort()
    : [];
  const readmeLines = readLines('docs/decisions/README.md');
  if (readmeLines) {
    const listLine = readmeLines.find((t) => /现有[:：]/.test(t));
    if (!listLine) {
      err('docs/decisions/README.md', 0, 'C11', '缺"现有"清单行——ADR 清单双向比对锚点失效');
    } else {
      const mentioned = (listLine.match(/ADR \d{3}/g) || []);
      const actualIds = actual.map((f) => `ADR ${f.slice(0, 3)}`);
      const missingInReadme = actualIds.filter((x) => !mentioned.includes(x));
      const ghostInReadme = mentioned.filter((x) => !actualIds.includes(x));
      if (missingInReadme.length > 0) {
        err('docs/decisions/README.md', 0, 'C11', `清单漏列实存 ADR：${missingInReadme.join('、')}（新 ADR 须同 commit 更新清单行）`);
      }
      if (ghostInReadme.length > 0) {
        err('docs/decisions/README.md', 0, 'C11', `清单列出不存在的 ADR：${ghostInReadme.join('、')}（幽灵条目——目录已无此文件）`);
      }
    }
  }
  // ② 准则计数（CODEBUDDY §4.2 ↔ coding-discipline §5 实数——数字条目 1./2./… 计数）
  // 防御等级对称（复审 P3-4 修复）：锚行/文件缺失即 err（fail-closed），与 ①ADR 侧一致——
  // 锚点消失属检查失效形态，静默跳过会让计数比对悄悄变空转
  const cdLines = readLines('.codebuddy/rules/coding-discipline.md');
  const cbLines = readLines('CODEBUDDY.md');
  if (!cdLines) {
    err('.codebuddy/rules/coding-discipline.md', 0, 'C11', '准则计数源文件不可读——比对锚点失效');
  } else if (!cbLines) {
    err('CODEBUDDY.md', 0, 'C11', 'CODEBUDDY.md 不可读——准则计数声明锚点失效');
  } else {
    let inSection5 = false;
    let count = 0;
    for (const t of cdLines) {
      if (/^##\s*5\./.test(t)) { inSection5 = true; continue; }
      if (inSection5 && /^##\s/.test(t)) break;
      if (inSection5 && /^\d+\.\s/.test(t)) count++;
    }
    // 锚行匹配与数字提取用同一正则（防"锚行命中但提取 NaN"的分支落错——行内其他"N 条"字样
    // 会令宽匹配 find 命中而严提取失败；统一后两者恒一致）
    const ANCHOR_COUNT_RE = /agent 工作流[^\d]*(\d+)\s*条/;
    const cbLine = cbLines.find((t) => ANCHOR_COUNT_RE.test(t));
    if (!cbLine) {
      err('CODEBUDDY.md', 0, 'C11', '缺"agent 工作流 N 条"声明行——准则计数比对锚点失效（复审 P3-4：fail-closed 对称）');
    } else if (count === 0) {
      err('.codebuddy/rules/coding-discipline.md', 0, 'C11', '§5 数字条目计数为零——节结构变更致锚点失效');
    } else {
      const declared = Number((cbLine.match(ANCHOR_COUNT_RE) || [])[1]);
      if (declared !== count) {
        err('CODEBUDDY.md', 0, 'C11', `准则计数漂移：§4.2 声明 agent 工作流 ${declared} 条，coding-discipline §5 实数 ${count} 条——双向对齐（12-08 审计 context-injection:74 漂移同型根治）`);
      }
    }
  }
}

// ---------- C12 C 系列表述单一事实源：结构性文档 C1-Cx 表述 ↔ 本文件实际实现上限 ----------
// 根治待办（2026-12-15 登记，同批销项）：C 系列范围表述三次同型漂移（PR #39 漏 context-injection、
// PR #57 漏 ci.yml:22、PR #59 再漏 context-injection §四）——人工枚举同步清单必然有漏。
// 根治形态：**代码即单一事实源**——err/warn 调用的 'C\d+' 编号字面量集合 = 实际实现面，
// 7 个结构性文档的 C1-Cx 表述与之双向比对（超前/落后均 error，纯二元确定性）。
// 检查面（活描述文档）：CODEBUDDY / checks/README / checks/run_all / checks/render_facts /
// README / docs/context-injection / .github/workflows/ci.yml（+本文件头注）。
// 豁免（登记类文件，天然时点语义）：CHANGELOG（append-only）/ specs/**（快照+登记）/
// memory/decisions+pitfalls（时点流水）/ docs/decisions/**（ADR 历史时点叙事——复审 P2-3 补）。
const C12_SCOPE_DOCS = [
  'CODEBUDDY.md',
  'checks/README.md',
  'checks/run_all.js',
  'checks/render_facts.js',
  'README.md',
  'docs/context-injection.md',
  '.github/workflows/ci.yml',
  'checks/doc_consistency.js', // 自身头注（本函数实装后先落后一格——首跑红项即工作演示）
];
function checkCSeriesRange() {
  // 事实源：本文件源码中带单引号的 'C\d+'（含 'C4b' 形态）字面量集合 → 数字上限。
  // 提取面=全文件带引号字面量（不限于 err/warn 调用——含 caller 参数/比较字面量，复审 P3-2
  // 如实修正：当前等价 max 不变；保守性=残留低位字面量不抬高 max，无漏报风险）
  const self = fs.readFileSync(path.join(PROJECT_DIR, 'checks', 'doc_consistency.js'), 'utf8');
  const codes = new Set();
  for (const m of self.matchAll(/'C(\d+)(b)?'/g)) codes.add(Number(m[1]));
  if (codes.size === 0) {
    err('checks/doc_consistency.js', 0, 'C12', '源码 C 编号字面量提取为零——事实源锚点失效');
    return;
  }
  const actualMax = Math.max(...codes);
  for (const doc of C12_SCOPE_DOCS) {
    const lines = readLines(doc);
    if (!lines) continue; // C1 已报缺失
    lines.forEach((text, i) => {
      // 历史叙事豁免（窄判据）：行内 C1-Cx 表述描述的是过去时点范围——判据=同句含过去式事故/
      // 时点叙事标记（"漏网/事故形态/时点"）。宽日期豁免会误放活声明行（context-injection:224
      // 含"2026-12-07 事故"字样但其 C 范围表述是当前活声明——首版教训，勿在豁免例子里写具体范围数字）。
      if (/事故形态|时点快照/.test(text)) return;
      for (const m of text.matchAll(/C1-C(\d+)/g)) {
        const declared = Number(m[1]);
        if (declared > actualMax) {
          err(doc, i + 1, 'C12', `超前声明 C1-C${declared}（实际实现至 C${actualMax}）——表述承诺了不存在的检查`);
        } else if (declared < actualMax) {
          err(doc, i + 1, 'C12', `落后声明 C1-C${declared}（实际已实现至 C${actualMax}）——新检查入链时漏同步本处（三次同型漂移根治对象）`);
        }
      }
    });
  }
}

// ---------- 汇总输出 ----------
function main() {
  checkDeadPaths();
  checkMemoryList();
  checkAssertions();
  checkFreshness();
  checkFactMirrors();
  checkFactRefs();
  checkDirMap();
  checkRenameAnnotations();
  checkEarsSyntax();
  checkDocMap();
  checkCountFacts();
  checkCSeriesRange();
  checkLiveDocBumpPending();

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
