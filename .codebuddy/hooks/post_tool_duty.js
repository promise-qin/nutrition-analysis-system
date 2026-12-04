#!/usr/bin/env node
/**
 * PostToolUse hook：条件触发型义务的信号层（matcher: Write|Edit）。
 * 治理文件被修改的瞬间注入 [SYNC-DUTY] 提醒——解决"改了治理文件却忘了同步义务"的
 * 触发时刻无信号问题（ADR 001 增补六：义务三级落位法的第②级）。
 * 机制：stdout JSON additionalContext 注入上下文；调试走 stderr；崩溃安全，绝不阻塞工具调用。
 */
'use strict';
const fs = require('fs');
const path = require('path');

const PROJECT_DIR = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();

// 治理文件集：改动即触发同步/记录义务核对的路径
const GOV_PREFIXES = [
  '.codebuddy/', 'docs/', 'memory/', 'specs/', 'plans/', 'checks/',
];
const GOV_ROOT_FILES = [
  'README.md', 'CODEBUDDY.md', 'CHANGELOG.md', 'constitution.md', 'CODEBUDDY.local.md',
];

const GOV_ROOT_FILES_LC = GOV_ROOT_FILES.map((f) => f.toLowerCase());

function isGovernanceFile(filePath) {
  if (!filePath) return false;
  const norm = String(filePath).replace(/\\/g, '/').toLowerCase();
  const proj = PROJECT_DIR.replace(/\\/g, '/').toLowerCase();
  const rel = norm.startsWith(proj) ? norm.slice(proj.length + 1) : norm;
  const base = path.basename(norm);
  // 根级治理文件：相对路径不含 /（排除子目录同名文件，如 app/README.md）
  if (GOV_ROOT_FILES_LC.includes(base) && !rel.includes('/')) return true;
  return GOV_PREFIXES.some((p) => rel.startsWith(p) || norm.startsWith(p));
}

const DUTY = [
  '[SYNC-DUTY]',
  '刚修改了治理文件——收尾前核对：CODEBUDDY §4.5 同步四项（README/目录地图/注入说明/memory README）',
  '与记录义务（该进 decisions/pitfalls 的进档，CHANGELOG 增补；该进待办的进 pending-rules 任务待办区）。[/SYNC-DUTY]',
].join('\n');

function emit(context) {
  process.stdout.write(JSON.stringify({
    continue: true,
    suppressOutput: false,
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext: context,
    },
  }));
  process.exit(0);
}

try {
  try { fs.appendFileSync(path.join(PROJECT_DIR, 'temp', 'posttool_probe.log'), `${new Date().toISOString()} triggered\n`); } catch (_) {}
  let raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch (_) { /* 无 stdin 也继续 */ }
  let filePath = null;
  try { filePath = JSON.parse(raw).tool_input.file_path; } catch (_) { /* 解析失败不注入 */ }

  if (filePath && isGovernanceFile(filePath)) {
    process.stderr.write(`[post_tool_duty] hit: ${filePath}\n`);
    emit(DUTY);
  }
  emit(''); // 未命中：静默零噪音
} catch (e) {
  process.stderr.write(`[post_tool_duty] ERROR: ${e.message}\n`);
  emit('');
}
