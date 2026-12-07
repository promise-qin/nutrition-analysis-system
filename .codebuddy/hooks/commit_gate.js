#!/usr/bin/env node
/**
 * PreToolUse hook：git 操作门禁（matcher: Bash）——commit/push/merge 三路（ADR 001 增补六 + ADR 003）。
 * 语义（官方契约）：
 *   - 非 git commit/push/merge 命令 → exit 0（每个 Bash 调用都跑，先廉价退出）
 *   - commit + 检查通过 → exit 0 静默放行
 *   - commit + 有 error + HARD_BLOCK=false（观察期）→ exit 2：stderr 传给 agent（agent 自观察——见漂移详情修复后重试，误报即观察信号）
 *   - commit + 有 error + HARD_BLOCK=true → JSON permissionDecision:"deny"（deny 消息含下一步动作）
 *   - push 到 main / main 上 merge / main 上 wip commit → GIT_ENFORCE 控制 warn 或 deny；force push main 恒 deny
 *   - push 特性分支 → 跑 doc_consistency（commit 与 push 之间工作区可能有新变化）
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

// 按引号外的 shell 连接符（&& || ; | &）切成片段——引号内的连接符是字面量，不切。
// 背景：原正则 [^;&|]* 不跨 '&'/'|'，`x && git push` 的 git 与 push 被切断而漏判（2026-12-07 实测）。
function splitSegments(cmd) {
  const s = String(cmd);
  const out = [];
  let cur = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "'" || c === '"') {
      const q = c;
      let j = i + 1;
      while (j < s.length && s[j] !== q) j += (q === '"' && s[j] === '\\') ? 2 : 1;
      cur += s.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === '&' || c === '|' || c === ';') {
      if (cur.trim()) out.push(cur);
      cur = '';
      if ((c === '&' || c === '|') && s[i + 1] === c) i += 1; // 吞掉 && / || 的第二个字符
      i += 1;
      continue;
    }
    cur += c;
    i += 1;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

// 取 `sh -c '<...>'` / `bash -c "<...>"` 的 -c 引号内容；无匹配返回 ''（只展开一层，不递归）
function shDashCInner(seg) {
  const m = String(seg).match(/(?:^|\s)(?:\S*\/)?(?:ba)?sh\s+-c\s+(?:"([^"]*)"|'([^']*)')/);
  if (!m) return '';
  return m[1] !== undefined ? m[1] : m[2];
}

// 把一段命令展开成"待检查片段列表"：自身 + （若是 sh -c 形态）其引号内各片段
function expandForCheck(cmd) {
  const segs = [];
  for (const seg of splitSegments(cmd)) {
    segs.push(seg);
    const inner = shDashCInner(seg);
    if (inner) for (const sub of splitSegments(inner)) segs.push(sub);
  }
  return segs;
}

function isGitCommit(cmd) {
  const bare = stripQuoted(cmd);
  // git commit（含 -C 子目录、多 flag 后置；不含 git log --grep commit 等查询）
  return /\bgit\b[^;&|]*\bcommit\b/.test(bare) && !/\bgit\b[^;&|]*\b(log|show|reflog)\b/.test(bare);
}

// ---------- commit-msg 校验（CODEBUDDY §5 规范；MSG_ENFORCE 控制 warn / deny） ----------
// 只校验 -m "<首行>" 形式；-F / heredoc 消息对本 hook 不可见 → 跳过（文档门禁照跑）。
const MSG_ENFORCE = true; // 2026-12-07 翻 deny：观察期 8 commit 零不合规；误报回退=改回 false + pitfalls 登记 + 告知用户
// 描述 ≤50 字符（\S + ≤49），句末不得为标点（规范"句末无句号"）；squash 追加的 " (#N)" 以 ) 结尾，放行
const COMMIT_RE = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\((gov|docs|checks|hooks|adr|specs|memory|prd|web|desktop|mobile|api|scaffolding)\))?(!)?: \S.{0,48}[^\s.。,，;；:：!！?？]$/;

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

// ---------- git 操作门禁（ADR 003）：push / merge / wip 规则 ----------
const GIT_ENFORCE = false; // false=观察期（stderr 警告不拦）；true=deny JSON 阻断。force push main 例外：恒 deny
const PROTECTED = 'main';

function currentBranch() {
  if (process.env.COMMIT_GATE_BRANCH_OVERRIDE) return process.env.COMMIT_GATE_BRANCH_OVERRIDE; // 红绿探针用
  try {
    const h = fs.readFileSync(path.join(PROJECT_DIR, '.git', 'HEAD'), 'utf8').trim();
    return h.startsWith('ref: refs/heads/') ? h.slice('ref: refs/heads/'.length) : '(detached)';
  } catch (_) { return ''; }
}

function isGitPush(cmd) { return /\bgit\b[^;&|]*\bpush\b/.test(stripQuoted(cmd)); }
function isGitMerge(cmd) { return /\bgit\b[^;&|]*\bmerge\b/.test(stripQuoted(cmd)); }

// 解析 push 的目标分支：refspec 末段（origin main / origin HEAD:main / origin :main），无 refspec 则取当前分支
function pushTarget(cmd) {
  const bare = stripQuoted(cmd);
  const toks = bare.split(/\s+/).filter(Boolean);
  const isDelete = /(^|\s)(-d|--delete)(\s|$)/.test(bare);
  // 取最后一个非 flag token 作为 refspec（若含 / 或 : 则是 refspec）
  let ref = '';
  for (let i = toks.length - 1; i > 0; i--) {
    const t = toks[i];
    if (t.startsWith('-')) break;
    if (t.includes('/') || t.includes(':')) { ref = t; break; }
  }
  let target;
  if (ref) {
    const dst = ref.includes(':') ? ref.split(':')[1] : ref.split('/').slice(1).join('/');
    target = dst.replace(/^refs\/heads\//, '') || currentBranch();
  } else {
    target = currentBranch();
  }
  return { target, isDelete };
}

function denyGit(reason) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason,
    },
  }));
  process.exit(0);
}
function warnGit(rule, hint) {
  process.stderr.write(`[commit_gate] 观察期（ADR 003，暂不拦，翻 deny 前请修正）：${rule}\n  → ${hint}\n`);
}
function enforceOrWarn(isHardDeny, rule, hint) {
  if (isHardDeny || GIT_ENFORCE) denyGit(`${rule}\n  → ${hint}`);
  else warnGit(rule, hint);
}

const HINT_MAIN = `main 只接受 PR squash 合入（ADR 003）：git switch -c agent/<slug> → commit → git push -u origin agent/<slug> → gh pr create --base main`;

try {
  let raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch (_) { /* 无 stdin：放行 */ }
  let command = '';
  try { command = JSON.parse(raw).tool_input.command || ''; } catch (_) { /* 放行 */ }

  // 三路判定遍历全部片段（引号外连接符切分 + sh -c 引号内一层展开）——
  // 防 `x && git push`、`bash -c "git push"` 这类包装/链式绕过门禁（2026-12-07 实测缺口）。
  // 解析（pushTarget / isForce）也必须用检出为 push 的那个片段，不能用整条 command——
  // 否则 `warmup.sh && git push` 会把 warmup.sh 当 refspec、`-c "git push -f"` 的 -f 被剥引号吞掉。
  const segs = expandForCheck(command);
  const isCommit = segs.some(isGitCommit);
  const isPush = segs.some(isGitPush);
  const isMerge = segs.some(isGitMerge);
  if (!isCommit && !isPush && !isMerge) process.exit(0); // 廉价退出

  const branch = currentBranch();

  // ---- push 规则 ----
  if (isPush) {
    const pushSeg = segs.find(isGitPush);
    const { target, isDelete } = pushTarget(pushSeg);
    const isForce = /(^|\s)(-f|--force|--force-with-lease)(\s|=|$)/.test(pushSeg);
    if (target === PROTECTED && !isDelete) {
      if (isForce) denyGit(`拒绝：force push 到 ${PROTECTED}（ADR 003，无合法场景）。\n  → 本地重做后 push 到特性分支走 PR`);
      enforceOrWarn(false, `直接 push 到 ${PROTECTED}`, HINT_MAIN);
    } else if (!isDelete) {
      // 特性分支 push：跑文档门禁（与 commit 同检查——commit 与 push 之间工作区可能有新变化）
      process.stderr.write(`[commit_gate] git push → ${target || '(当前分支)'}，running doc_consistency...\n`);
      const r = runConsistencyCheck();
      if (!r.ok) {
        if (readHardBlock()) denyGit(`push 被拒：治理文档存在漂移（doc_consistency 未通过）。\n下一步：node checks/doc_consistency.js 查看详情，修复后再 push。\n详情：\n${r.detail}`);
        process.stderr.write(`[commit_gate] 观察期：文档漂移未清，本次 push 放行但请修复：\n${r.detail}\n`);
      } else {
        process.stderr.write('[commit_gate] checks passed, allowing push\n');
      }
    }
    process.exit(0);
  }

  // ---- merge 规则：main 上非 ff merge → 用 PR squash ----
  if (isMerge) {
    const isFfOnly = /(^|\s)--ff-only(\s|$)/.test(stripQuoted(command));
    if (branch === PROTECTED && !isFfOnly) {
      enforceOrWarn(false, `在 ${PROTECTED} 上 merge 会产生 merge commit`, `用 PR squash 合入：gh pr merge --squash --delete-branch；或仅同步用 git pull --ff-only`);
    }
    process.exit(0);
  }

  // ---- commit 规则（现有 + wip 在 main）----
  if (branch === PROTECTED) {
    const subj = extractSubject(command);
    if (subj !== null && /^wip(\(|:)/i.test(subj)) {
      enforceOrWarn(false, `在 ${PROTECTED} 上提交 wip: 存档点`, `wip 只在特性分支：先 git switch -c agent/<slug>`);
    }
  }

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
