#!/usr/bin/env node
/**
 * PreToolUse hook：git commit 门禁（matcher: Bash）——文档漂移未清不许提交（第③级）。
 * 语义（官方契约）：
 *   - 非 commit 命令 → exit 0（每个 Bash 调用都跑，先廉价退出）
 *   - commit + 检查通过 → exit 0 静默放行
 *   - commit + 有 error + HARD_BLOCK=false（观察期）→ exit 1 非阻塞警告（stderr）
 *   - commit + 有 error + HARD_BLOCK=true → JSON permissionDecision:"deny"（deny 消息含下一步动作）
 * HARD_BLOCK 开关从 checks/doc_consistency.js 头部读取（单一事实源，与 Stop hook 同步升级）。
 * 词法级剥引号防误杀：-m "fix git commit bug" 不算 commit 命令。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PROJECT_DIR = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();
// 检查链走 run_all（双引擎：成熟 agentsmd-lint 由 run_all 在非 hook 模式下跑；此处 --hook 语义下跑自研层）
const CHECK_SCRIPT = path.join(PROJECT_DIR, 'checks', 'run_all.js');

function readHardBlock() {
  try {
    const head = fs.readFileSync(CHECK_SCRIPT, 'utf8').split(/\r?\n/).slice(0, 30).join('\n');
    const m = head.match(/const\s+HARD_BLOCK\s*=\s*(true|false)/);
    return m ? m[1] === 'true' : false;
  } catch (_) {
    return false; // 读不到按观察期处理，不误拦
  }
}

function stripQuoted(cmd) {
  return String(cmd)
    .replace(/'[^']*'/g, ' ')
    .replace(/"([^"\\]|\\.)*"/g, ' ');
}

function isGitCommit(cmd) {
  const bare = stripQuoted(cmd);
  // git commit（含 -C 子目录、多 flag 后置；不含 git log --grep commit 等查询）
  return /\bgit\b[^;&|]*\bcommit\b/.test(bare) && !/\bgit\b[^;&|]*\b(log|show|reflog)\b/.test(bare);
}

function runConsistencyCheck() {
  try {
    execFileSync('node', [CHECK_SCRIPT], {
      cwd: PROJECT_DIR,
      encoding: 'utf8',
      timeout: 15000, // 毫秒：15 秒上限（防检查卡死阻塞提交）
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true };
  } catch (e) {
    const out = `${e.stdout || ''}\n${e.stderr || ''}`.trim();
    return { ok: false, detail: out.split(/\r?\n/).slice(-8).join('\n') };
  }
}

try {
  let raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch (_) { /* 无 stdin：放行 */ }
  let command = '';
  try { command = JSON.parse(raw).tool_input.command || ''; } catch (_) { /* 放行 */ }

  try {
    // 诊断探针（ADR 001 增补七排查）：每次 PreToolUse 事件真实送达即落盘一行——区分'事件未触发'vs'触发但 stderr 不可见'（新会话删）
    fs.appendFileSync(path.join(PROJECT_DIR, 'temp', 'pretool_probe.log'), `${new Date().toISOString()} matcher-hit cmd=${String(command).slice(0, 80)}\n`);
  } catch (_) { /* 探针失败不影响主逻辑 */ }
  if (!command || !isGitCommit(command)) process.exit(0); // 廉价退出

  process.stderr.write('[commit_gate] git commit detected, running doc_consistency...\n');
  const result = runConsistencyCheck();

  if (result.ok) {
    process.stderr.write('[commit_gate] checks passed, allowing commit\n');
    process.exit(0);
  }

  const HARD_BLOCK = readHardBlock();
  if (!HARD_BLOCK) {
    process.stderr.write('[commit_gate] 观察期（HARD_BLOCK=false）：治理文档漂移未清——本次放行但提醒：\n'
      + `${result.detail}\n`
      + '修复漂移或将 checks/doc_consistency.js 的 HARD_BLOCK 置 true 以启用阻断。\n');
    process.exit(1); // 官方语义：非阻塞警告
  }

  // 阻断：结构化 JSON + exit 0（deny 消息给下一步动作，agent 会照做——社区实证）
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: '提交被拒：治理文档存在漂移（doc_consistency 检查未通过）。'
        + '下一步：运行 node checks/doc_consistency.js 查看详情，修复全部 error 后再提交。'
        + `详情：\n${result.detail}`,
    },
  }));
  process.exit(0);
} catch (e) {
  process.stderr.write(`[commit_gate] ERROR: ${e.message}\n`);
  process.exit(0); // 崩溃安全：门禁自身故障不阻塞提交
}
