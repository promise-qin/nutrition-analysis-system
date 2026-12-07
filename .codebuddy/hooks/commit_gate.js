#!/usr/bin/env node
/**
 * PreToolUse hook：git commit 门禁（matcher: Bash）——文档漂移未清不许提交（第③级）。
 * 语义（官方契约）：
 *   - 非 commit 命令 → exit 0（每个 Bash 调用都跑，先廉价退出）
 *   - commit + 检查通过 → exit 0 静默放行
 *   - commit + 有 error + HARD_BLOCK=false（观察期）→ exit 2：stderr 传给 agent（agent 自观察——见漂移详情修复后重试，误报即观察信号）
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
// HARD_BLOCK 开关直读 doc_consistency.js（单一事实源；开关读取与检查执行入口分离，防改挂入口时链路被断）
const SWITCH_FILE = path.join(PROJECT_DIR, 'checks', 'doc_consistency.js');

function readHardBlock() {
  try {
    const head = fs.readFileSync(SWITCH_FILE, 'utf8').split(/\r?\n/).slice(0, 30).join('\n');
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

// ---------- commit-msg 校验（CODEBUDDY §5 规范；观察期 warn，零误报后翻 deny） ----------
// 只校验 -m "<首行>" 形式；-F / heredoc 消息对本 hook 不可见 → 跳过（文档门禁照跑）。
const MSG_ENFORCE = false; // false=观察期（stderr 警告不拦）；true=deny JSON 阻断
const COMMIT_RE = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\((gov|docs|checks|hooks|adr|specs|memory|prd|web|desktop|mobile|api|scaffolding)\))?(!)?: \S.{0,49}$/;

function extractSubject(cmd) {
  // 取第一个 -m 的引号内容的首行（支持 "..." 与 '...'）；无 -m 返回 null
  const m = String(cmd).match(/(?:^|\s)-m\s+(?:"([^"]*)"|'([^']*)')/);
  if (!m) return null;
  return (m[1] !== undefined ? m[1] : m[2]).split(/\r?\n/)[0];
}

function checkCommitMsg(cmd) {
  const subject = extractSubject(cmd);
  if (subject === null) return { skipped: true };
  if (COMMIT_RE.test(subject)) return { ok: true, subject };
  return { ok: false, subject };
}

function emitMsgWarn(subject) {
  process.stderr.write(
    '[commit_gate] 观察期：commit 主题不符合 CODEBUDDY §5 规范（暂不拦，翻 deny 前请修正）。\n'
    + `  实际：${subject}\n`
    + '  规范：<type>(<scope>): <中文描述 ≤50 字符，句末无句号>\n'
    + '  type：feat fix docs style refactor perf test build ci chore revert\n'
    + '  scope：gov docs checks hooks adr specs memory prd web desktop mobile api scaffolding\n'
    + '  示例：docs(gov): 清除残留待技术栈表述\n',
  );
}

function runConsistencyCheck() {
  try {
    execFileSync('node', [CHECK_SCRIPT, '--gate'], {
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

  if (!command || !isGitCommit(command)) process.exit(0); // 廉价退出

  // commit-msg 校验：观察期 warn / 阻断档 deny（消息格式问题独立于文档漂移，先判先报）
  const msg = checkCommitMsg(command);
  if (msg.skipped) {
    process.stderr.write('[commit_gate] commit-msg 校验跳过（-F/heredoc 消息不可见；请自查 §5 规范）\n');
  } else if (!msg.ok) {
    if (MSG_ENFORCE) {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: `提交被拒：commit 主题不符合 CODEBUDDY §5 规范。实际："${msg.subject}"。\n`
            + '规范：<type>(<scope>): <中文描述 ≤50 字符，句末无句号>；type/scope 见 CODEBUDDY §5。\n'
            + '示例：docs(gov): 清除残留待技术栈表述',
        },
      }));
      process.exit(0);
    }
    emitMsgWarn(msg.subject);
  }

  process.stderr.write('[commit_gate] git commit detected, running doc_consistency...\n');
  const result = runConsistencyCheck();

  if (result.ok) {
    process.stderr.write('[commit_gate] checks passed, allowing commit\n');
    process.exit(0);
  }

  const HARD_BLOCK = readHardBlock();
  if (!HARD_BLOCK) {
    // 观察期 exit 2（ADR 001 增补六修正）：官方语义 exit 2 的 stderr 才传给 agent——
    // 观察期从'无人观察'修正为'agent 自观察'：agent 看到漂移详情，修复后重试提交，通过即放行。
    process.stderr.write('[commit_gate] 观察期：治理文档漂移未清，本次 commit 被拦——请修复以下漂移后重试：\n'
      + `${result.detail}\n`
      + '（全绿后自动放行；误报请报告用户——这就是观察期的观察方式。HARD_BLOCK=true 时改 deny JSON 阻断。）\n');
    process.exit(2);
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
