#!/usr/bin/env node
/**
 * 事实镜像生成器（ADR 001 增补七 / Q00 四分法 Generate 位）。
 * 从结构化事实源渲染两个标记块（BEGIN/END）；标记块外内容不碰。
 * 事实源（只读）：settings.json、.codebuddy/rules/ frontmatter、checks/ 清单、
 *   doc_consistency.js 头部 HARD_BLOCK、memory/ 清单、git 跟踪计数。
 * 用法：node checks/render_facts.js           → 干跑：比对现文件，报告漂移（exit 1）
 *       node checks/render_facts.js --write   → 写入两文件标记块内
 * 安全算法：双标记→整体替换；仅单标记或无标记→报错不追加（追加是危险失败模式）。
 * 幂等性：连续 --write 两次，第二次 git diff 应零变化。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const PROJECT_DIR = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();
const WRITE = process.argv.includes('--write');

const MARK = {
  gov: { file: 'README.md', begin: '<!-- BEGIN:GOV-FACTS -->', end: '<!-- END:GOV-FACTS -->' },
  hooks: { file: 'docs/context-injection.md', begin: '<!-- BEGIN:HOOK-FACTS -->', end: '<!-- END:HOOK-FACTS -->' },
};

// ---------- 事实采集 ----------
function collectFacts() {
  const settings = JSON.parse(fs.readFileSync(path.join(PROJECT_DIR, '.codebuddy/settings.json'), 'utf8'));
  const hookEvents = Object.keys(settings.hooks || {});

  const rulesDir = path.join(PROJECT_DIR, '.codebuddy/rules');
  let always = 0;
  let requested = 0;
  for (const f of fs.readdirSync(rulesDir).filter((x) => x.endsWith('.md'))) {
    const head = fs.readFileSync(path.join(rulesDir, f), 'utf8').split(/\r?\n/).slice(0, 6).join('\n');
    if (/alwaysApply:\s*true/.test(head)) always++;
    else requested++;
  }

  const checksScripts = fs.readdirSync(path.join(PROJECT_DIR, 'checks'))
    .filter((f) => f.endsWith('.js')).sort();

  const hardBlockMatch = fs.readFileSync(path.join(PROJECT_DIR, 'checks/doc_consistency.js'), 'utf8')
    .split(/\r?\n/).slice(0, 30).join('\n').match(/const\s+HARD_BLOCK\s*=\s*(true|false)/);

  const memoryFiles = fs.readdirSync(path.join(PROJECT_DIR, 'memory'))
    .filter((f) => f.endsWith('.md')).sort();

  // specs 相位（待办 #15①：相位状态入结构化数据源——三件套 spec.md Status 头扫描）
  const specsDir = path.join(PROJECT_DIR, 'specs');
  const specPhases = [];
  if (fs.existsSync(specsDir)) {
    for (const d of fs.readdirSync(specsDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!d.isDirectory() || d.name === '_templates') continue;
      const specPath = path.join(specsDir, d.name, 'spec.md');
      if (!fs.existsSync(specPath)) continue;
      // 扫描窗对齐 _templates spec.md 结构（Status 位于头部注释区之后，前 4 行不够）
      const head = fs.readFileSync(specPath, 'utf8').split(/\r?\n/).slice(0, 12).join('\n');
      const status = (head.match(/\*\*Status\*\*:\s*(\w+)/) || [])[1] || 'unknown';
      specPhases.push(`${d.name}=${status}`);
    }
  }

  return {
    settings, hookEvents, always, requested, checksScripts,
    hardBlock: hardBlockMatch ? hardBlockMatch[1] === 'true' : false,
    memoryFiles,
    specPhases,
  };
}

// ---------- 渲染 ----------
function renderGovBlock(f) {
  return [
    `- 治理资产：规则 ${f.always + f.requested} 个（${f.always} always + ${f.requested} agent-requested）；hook 事件 ${f.hookEvents.length} 个；checks 脚本 ${f.checksScripts.length} 个；memory 文件 ${f.memoryFiles.length} 个`,
    `- 能力实态：双注入（SESSION-CONTEXT/CORE-REMINDER）+ 信号（SYNC-DUTY）+ 门禁（PreToolUse git 操作/自保护 self_guard + Stop 收尾，HARD_BLOCK=${f.hardBlock ? 'true 阻断' : 'false 观察期不阻断'}）`,
    `- 检查链：node checks/run_all.js（成熟引擎 agentsmd-lint + 自研 doc_consistency C1-C13 + design.md lint DESIGN.md）`,
    `- spec 相位（结构化扫描 specs/*/spec.md Status 头）：${f.specPhases.length > 0 ? f.specPhases.join('；') : '（无）'}`,
    `- 已实建：000-scaffolding 脚手架（T1-T19 全收口，2026-12-26 归档 docs/archive/specs/）+ 001-admin-console 管理端基础（T1-T13 全收口，2026-12-18 归档 docs/archive/specs/）+ 002-ui-design 整体 UI 设计（T001-T011 全收口，2026-12-23 归档 docs/archive/specs/——令牌/DESIGN.md 防线/布局/登录页 v8/i18n 工具链落地）+ 003-frontend-base 前端基座（yudao-ui-admin-vue3 vendored，ADR 004）；待定：营养数据源技术决策（[fact:data-source]，specs/004 营养口径底座 data-model 相位前——顺延两轮，2026-12-25 ADR 004 编号改写）；技术栈已定（ADR 002）`,
  ].join('\n');
}

function renderHooksBlock(f) {
  const lines = ['| 事件 | matcher | 脚本 | timeout |', '|---|---|---|---|'];
  for (const ev of f.hookEvents) {
    for (const entry of f.settings.hooks[ev]) {
      const matcher = entry.matcher || '（全部）';
      for (const h of entry.hooks) {
        const script = (h.command || '').match(/([^\/\\]+\.js)/);
        lines.push(`| ${ev} | ${matcher} | ${script ? script[1] : h.command} | ${h.timeout || '默认'} |`);
      }
    }
  }
  return lines.join('\n');
}

// ---------- 四分支安全 upsert ----------
function upsert(file, begin, end, rendered) {
  const text = fs.readFileSync(path.join(PROJECT_DIR, file), 'utf8');
  const hasB = text.includes(begin);
  const hasE = text.includes(end);
  if (!hasB || !hasE) {
    return { ok: false, msg: `${file} 标记块 ${hasB ? '缺 END' : hasE ? '缺 BEGIN' : '缺失'}（${begin}）——手工放置标记对后再跑 --write` };
  }
  const bIdx = text.indexOf(begin);
  const eIdx = text.indexOf(end);
  if (eIdx < bIdx) return { ok: false, msg: `${file} 标记顺序颠倒` };
  const current = text.slice(bIdx + begin.length, eIdx).replace(/^\n/, '').replace(/\n$/, '');
  if (current === rendered) return { ok: true, changed: false, text: null };
  if (!WRITE) return { ok: true, changed: true, drift: true, text: null };
  const next = text.slice(0, bIdx + begin.length) + '\n' + rendered + '\n' + text.slice(eIdx);
  return { ok: true, changed: true, text: next };
}

function main() {
  const f = collectFacts();
  const results = [
    { ...MARK.gov, rendered: renderGovBlock(f) },
    { ...MARK.hooks, rendered: renderHooksBlock(f) },
  ];
  let driftCount = 0;
  let wrote = 0;
  for (const r of results) {
    const res = upsert(r.file, r.begin, r.end, r.rendered);
    if (!res.ok) { console.error(`[render_facts] ERROR ${res.msg}`); process.exit(1); }
    if (res.drift) {
      driftCount++;
      console.error(`[render_facts] 事实镜像过时: ${r.file}（${r.begin}）——${WRITE ? '已重写' : '跑 --write 或手改'} `);
    }
    if (WRITE && res.text) {
      fs.writeFileSync(path.join(PROJECT_DIR, r.file), res.text);
      wrote++;
      // C13 信号（2026-12-22）：写入事实镜像=活文档内容改动——commit 前 bump last_reviewed，否则 C13 门禁拦截
      console.log(`[render_facts] 已修改 ${r.file}——commit 前 bump last_reviewed（C13 门禁会拦）`);
    }
    if (WRITE && res.changed && !res.drift) wrote++;
  }
  if (WRITE) { console.log(`[render_facts] 写入 ${wrote} 处标记块`); return; }
  if (driftCount > 0) {
    console.error(`[render_facts] ${driftCount} 处事实镜像过时`);
    process.exit(1);
  }
  console.log('[render_facts] 事实镜像与结构一致');
}
main();
