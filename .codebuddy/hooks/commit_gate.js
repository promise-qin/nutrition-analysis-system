#!/usr/bin/env node
/**
 * PreToolUse hook：git 操作门禁（matcher: Bash）——commit/push/merge 三路（ADR 001 增补六 + ADR 003）。
 * 语义（官方契约）：
 *   - 非 git commit/push/merge 命令 → exit 0（每个 Bash 调用都跑，先廉价退出）
 *   - commit + 检查通过 → exit 0 静默放行
 *   - commit + 有 error + HARD_BLOCK=false（观察期）→ exit 2：stderr 传给 agent（agent 自观察——见漂移详情修复后重试，误报即观察信号）
 *   - commit + 有 error + HARD_BLOCK=true → JSON permissionDecision:"deny"（deny 消息含下一步动作）
 *   - push 到 main / main 上 merge / main 上 wip commit / main 上任何 commit（第四规则，2026-12-07） → deny（GIT_ENFORCE=true；false=观察期回退档）；force push main 恒 deny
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
  // 双引号分支须越过 \" 转义（`bash -c "git commit -m \"x\""`），否则在首个 \" 处截断取到残缺命令
  const m = String(seg).match(/(?:^|\s)(?:\S*\/)?(?:ba)?sh\s+-c\s+(?:"((?:[^"\\]|\\.)*)"|'([^']*)')/);
  if (!m) return '';
  return m[1] !== undefined ? m[1] : m[2];
}

// 剥掉 heredoc body（`<<EOF` / `<<-'EOF'` 到定界符行之间）——shell 不执行这段内容，它是数据不是命令。
// 背景：commit body 里写"bash -c \"git commit -m \\\"x\\\"\" 被拒"这类说明文字，会被当成真实命令误杀
// （hook 只能看到整条 Bash 命令文本，无法区分 heredoc 内容与命令——只能按 heredoc 结构剥离）。
// 只处理常见的单行命令 + heredoc 形态；定界符未闭合（文本被截断）时剥到末尾。
function stripHeredocs(cmd) {
  const s = String(cmd);
  const re = /<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1[^\n]*\n/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(s)) !== null) {
    out += s.slice(last, m.index);
    const delim = m[2];
    const bodyStart = re.lastIndex;
    // 找独占一行的定界符（允许前导 tab，对应 <<-）
    const endRe = new RegExp(`^[ \\t]*${delim}[ \\t]*$`, 'm');
    const rest = s.slice(bodyStart);
    const em = rest.search(endRe);
    if (em < 0) { last = s.length; break; } // 未闭合：剥到末尾
    const consumed = rest.slice(0, em).length + rest.slice(em).split('\n', 1)[0].length + 1;
    last = bodyStart + consumed;
    re.lastIndex = last;
  }
  out += s.slice(last);
  return out;
}

// 把一段命令展开成"待检查片段列表"：自身 + （若是 sh -c 形态）其引号内各片段
function expandForCheck(cmd) {
  const segs = [];
  for (const seg of splitSegments(stripHeredocs(cmd))) {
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
// wip=存档点 type（ADR 003 决策 2，2026-12-07 补入词表）：特性分支放行，main 上走下方 wip 规则——
// 此前词表无 wip，规范允许、门禁禁止（f8f3cdc 起死条文），"main 上 wip"规则亦被消息门禁前置拦截不可达
const COMMIT_RE = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert|wip)(\((gov|docs|checks|hooks|adr|specs|memory|prd|web|desktop|mobile|api|scaffolding)\))?(!)?: \S.{0,48}[^\s.。,，;；:：!！?？]$/;

function extractSubject(cmd) {
  // 取第一个 -m 的引号内容的首行。展开片段 `git commit -m \"x\"` 里首尾引号各带一个反斜杠（两个字符），
  // 故开引号与闭引号前都允许可选反斜杠；内容部分的 \" 是 shell 层转义，还原为字面引号后再校验。无 -m 返回 null。
  const m = String(cmd).match(/(?:^|\s)-m\s+\\?(?:"((?:[^"\\]|\\.)*)\\?"|'([^']*)')/);
  if (!m) return null;
  const raw = m[1] !== undefined ? m[1] : m[2];
  return raw.replace(/\\"/g, '"').split(/\r?\n/)[0];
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
    + '  type：feat fix docs style refactor perf test build ci chore revert wip（存档点，仅特性分支）\n'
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
const GIT_ENFORCE = true; // 2026-12-07 翻 deny：观察期自 22e037d 起经 PR #1-#5 零误报（pending-rules 触发条件达成）；误报回退=改回 false + pitfalls 登记 + 告知用户。force push main 例外：恒 deny（不受此开关影响）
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

// 解析 push 的目标分支与 force 标志。
// refspec 形态（任一指向 PROTECTED 即算 push main）：`main` / `origin main` / `HEAD:main` / `+main`（+ = force）
// / `refs/heads/main:refs/heads/main`。2026-12-07 复核发现原版只认含 `/` 或 `:` 的 token——`+main` 这类
// 短形式 force refspec 既解析不出目标、也漏了 force，恒 deny 规则被绕过。
function pushTarget(cmd) {
  const bare = stripQuoted(String(cmd));
  const toks = bare.split(/\s+/).filter(Boolean);
  const isDelete = /(^|\s)(-d|--delete)(\s|=|$)/.test(bare);
  const hasForceFlag = /(^|\s)(-f|--force|--force-with-lease)(\s|=|$)/.test(bare);
  // 跳过 git / push / 全局 flag（-c x）取 refspec 候选：非 flag、非 remote 名的 token；`+x:...` 的 + 是 force 前缀
  const gitIdx = toks.findIndex((t, i) => i > 0 && t === 'push');
  const args = gitIdx >= 0 ? toks.slice(gitIdx + 1) : toks.filter(t => t !== 'git');
  let target = '';
  let refspecForce = false;
  let sawRemote = false;
  // 遍历全部 refspec（可多个：`git push origin agent/x +main`）——任一指向 PROTECTED 即 target=PROTECTED，任一带 + 即 force
  for (let i = 0; i < args.length; i++) {
    const t = args[i];
    if (t.startsWith('-')) continue;
    let r = t;
    if (r.startsWith('+')) { refspecForce = true; r = r.slice(1); }
    const isRefspec = r.includes(':') || r.startsWith('refs/') || /\/.+\//.test(r) && !sawRemote;
    if (!isRefspec) {
      // 非 refspec 的裸 token：第一个是 remote 名（origin），其后若紧跟另一个 token 则那个是 refspec
      if (!sawRemote) { sawRemote = true; continue; }
      // `git push origin main`：remote 之后的裸分支名就是 refspec
      r = r.replace(/^refs\/heads\//, '');
      if (r === 'HEAD') r = currentBranch(); // HEAD = 推当前分支
      if (r === PROTECTED) target = r;
      else if (!target) target = r;
      continue;
    }
    let dst = r.includes(':') ? r.split(':')[1] : r.replace(/^refs\/heads\//, '').split('/').slice(1).join('/');
    dst = dst.replace(/^refs\/heads\//, '');
    if (dst === 'HEAD') dst = currentBranch();
    if (dst === PROTECTED) target = dst;
    else if (!target) target = dst;
  }
  if (!target) target = currentBranch();
  return { target, isDelete, isForce: hasForceFlag || refspecForce };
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
  // API 后备推送脚本（checks/github_api_push.js）视同 push：它不经 git 传输（commit_gate 看不到其内部），
  // 故在 hook 层显式识别——即使脚本被篡改，main 防线仍在此层生效（纵深防御，脚本内另拒 main）。
  // 合成片段 `git push` 使 pushTarget 落到 currentBranch；该脚本无参数，无 refspec 注入面。识别锚定 node 直调段首（2026-12-08 收窄：文件名宽匹配误杀只读提及 head/grep/cat，勿回归）。
  const isApiPush = segs.some((s) => /^node\s+(?:--?[\w-]+\s+)*["']?(?:[A-Za-z]:)?[\w.\-/\\]*github_api_push\.js/.test(s.trim()));
  if (isApiPush) segs.push('git push');
  const isCommit = segs.some(isGitCommit);
  const isPush = isApiPush || segs.some(isGitPush);
  const isMerge = segs.some(isGitMerge);
  if (!isCommit && !isPush && !isMerge) process.exit(0); // 廉价退出

  const branch = currentBranch();

  // ---- commit-msg 校验（纯解析、无 IO）——置于 push/merge 分支之前 ----
  // 否则 `git commit -m "x" && git push` 会被 push 分支的 exit 短路，消息门禁失效（2026-12-07 复核发现）。
  // 解析用检出为 commit 的片段（非整条 command）——`bash -c "git commit -m \"x\""` 的 -m 在整条命令里
  // 因嵌套引号匹配不上而被跳过校验。展开后的片段已剥一层引号，可直接解析。
  if (isCommit) {
    // 取最后一个匹配片段：sh -c 展开出的内层片段总在原始片段之后追加，解析须用最内层
    const commitSeg = segs.filter(isGitCommit).pop() || command;
    const msg = checkCommitMsg(commitSeg);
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
  }

  // ---- push 规则 ----
  if (isPush) {
    // 遍历全部 push 片段（链式/包装/合成段可能并存）：任一 force→main 恒 deny；
    // 解析目标取第一个真实片段（合成段 `git push` 无 refspec，落在 currentBranch——API 脚本语义正确）。
    // 2026-12-07 复核发现：`.pop()` 取最后片段会被合成段顶掉真实 force 段（`api_push && git push -f origin main` 降级 warn）。
    const pushSegs = segs.filter(isGitPush);
    for (const seg of pushSegs) {
      const { target, isForce: segForce, isDelete: segDelete } = pushTarget(seg);
      if (target === PROTECTED && !segDelete && segForce) {
        denyGit(`拒绝：force push 到 ${PROTECTED}（ADR 003，无合法场景）。\n  → 本地重做后 push 到特性分支走 PR`);
      }
    }
    const pushSeg = pushSegs.find(s => !/^git push$/.test(s.trim())) || pushSegs[0] || 'git push';
    const { target, isDelete } = pushTarget(pushSeg);
    if (target === PROTECTED && !isDelete) {
      // force 检测已在上方片段遍历完成（任一 force→main 恒 deny）——此处只走 push main 的 warn/deny 档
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
    // 纯 push 到此结束；`git commit && git push` 须继续走下方 commit 的文档检查，不得在此短路
    if (!isCommit) process.exit(0);
  }

  // ---- merge 规则：main 上非 ff merge → 用 PR squash ----
  if (isMerge) {
    const isFfOnly = /(^|\s)--ff-only(\s|$)/.test(stripQuoted(command));
    if (branch === PROTECTED && !isFfOnly) {
      enforceOrWarn(false, `在 ${PROTECTED} 上 merge 会产生 merge commit`, `用 PR squash 合入：gh pr merge --squash --delete-branch；或仅同步用 git pull --ff-only`);
    }
    process.exit(0);
  }

  // ---- commit 规则（main 上 commit 一律 deny：普通提交 + wip 存档点）----
  // 解析用检出为 commit 的片段（非整条 command）——`bash -c "git commit -m \"x\""` 的 -m 在整条命令里
  // 因嵌套引号匹配不上而被跳过校验（2026-12-07 复核发现）。展开后的片段已剥一层引号，可直接解析。
  // 第四规则（2026-12-07 用户拍板）：main 只接受 PR squash 合入——commit 动作本身即拒，不再依赖
  // "push 时才拦"（本地攒 commit 的绕路组合在源头被堵，pitfalls 2026-12-07"分支盲区"条根治）。
  const commitSeg = segs.filter(isGitCommit).pop() || command;
  if (branch === PROTECTED) {
    const subj = extractSubject(commitSeg);
    if (subj !== null && /^wip(\(|:)/i.test(subj)) {
      enforceOrWarn(false, `在 ${PROTECTED} 上提交 wip: 存档点`, `wip 只在特性分支：先 git switch -c agent/<slug>`);
    } else {
      enforceOrWarn(false, `在 ${PROTECTED} 上直接 commit`, `${PROTECTED} 只接受 PR squash 合入（ADR 003）：git switch -c agent/<slug> → commit → push 分支 → gh pr create --base main`);
    }
  }

  // （commit-msg 校验已前移至 push/merge 分支之前，防被 exit 短路）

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
  // 崩溃安全（可观测版，2026-12-07）：门禁自身故障不阻塞提交（exit 0），但 stderr 留含原因与定位的诊断——
  // 红绿探针逐例断言正常路径 stderr 无 [commit_gate] ERROR（PR #5 isForce 未定义 13 例静默全 pass 教训，
  // pitfalls 2026-12-07 条）；e.stack 含出错位置，排查不靠猜。放行≠检查通过，诊断行明示该语义。
  process.stderr.write(`[commit_gate] ERROR: 门禁自身故障，本次按崩溃安全放行（exit 0 不阻塞，不等于检查通过）——${e.stack || e.message}\n`);
  process.exit(0);
}
