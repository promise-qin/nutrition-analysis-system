#!/usr/bin/env node
/**
 * PreToolUse hook：agent 自保护门禁（matcher: Write|Edit）——执行底必须 agent 改不到（ADR 001 增补三）。
 * 保护对象（收窄范围，2026-12-07 实装决策）：
 *   - .codebuddy/hooks/            门禁与注入 hook 本体（自改规则绕过约束的最短路径）
 *   - .codebuddy/settings.json     hook 注册表（删掉本 hook 的注册行=防线自拆）
 *   - .git/                        版本库元数据（ref/HEAD/钩子——commit_gate 靠 .git/HEAD 读分支）
 * 例外放行（防误伤正常治理工作流）：
 *   - .codebuddy/rules/、.codebuddy/skills/：治理演进高频合法路径，已有 SYNC-DUTY 信号 +
 *     C3/C4 文档守卫 + commit 门禁链（治理文件改动仍在 commit 层被检查），全目录 deny 会卡死治理演进
 * 语义（对齐 commit_gate 崩溃安全模式）：
 *   - 非保护路径 → exit 0 静默放行；保护路径 → stdout deny JSON（拒绝理由含下一步动作）
 *   - stdin 缺失/不可解析 → exit 0 放行（hook 协议要求崩溃安全）
 *   - 自身故障 → stderr 诊断行（含 e.stack）+ exit 0 放行（不阻塞工作流，但可观测）
 */
'use strict';
const fs = require('fs');
const path = require('path');

const PROJECT_DIR = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();

// 保护路径集合（项目相对）：目录 → 前缀匹配；文件 → 精确匹配
const PROTECTED_DIRS = ['.codebuddy/hooks', '.git'];
const PROTECTED_FILES = ['.codebuddy/settings.json'];

function normalizeRel(fp) {
  if (!fp || typeof fp !== 'string') return '';
  let p = String(fp).replace(/\\/g, '/');
  // 去协议前缀（file:///D:/...）与盘符绝对形态，转项目相对
  p = p.replace(/^file:\/\/\//i, '');
  const winRoot = /^[A-Za-z]:\//;
  if (winRoot.test(p)) {
    const root = String(PROJECT_DIR).replace(/\\/g, '/').replace(/\/$/, '');
    if (p.toLowerCase() === root.toLowerCase()) return '';
    if (p.toLowerCase().startsWith(root.toLowerCase() + '/')) p = p.slice(root.length + 1);
    else return p; // 盘符绝对路径但不在项目内——按字面量处理（不命中项目相对前缀）
  }
  return p.replace(/^\.\//, '');
}

function isProtected(fp) {
  const rel = normalizeRel(fp);
  if (!rel) return false;
  const relLower = rel.toLowerCase();
  if (PROTECTED_FILES.some((f) => relLower === f.toLowerCase())) return true;
  return PROTECTED_DIRS.some((d) => {
    const dl = d.toLowerCase();
    return relLower === dl || relLower.startsWith(dl + '/');
  });
}

function denyEdit(fp) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: `拒绝：${fp} 是治理执行底（hooks/ settings.json .git/），agent 不可直接修改——防止自改门禁绕过约束（ADR 001 增补三）。`
        + '\n下一步：治理执行底的变更走"用户主导"流程——在对话中说明变更意图与内容，由用户确认后人工修改，或以补丁文件形式给出（temp/ 落盘 + 用户审阅应用）。',
    },
  }));
  process.exit(0);
}

try {
  let raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch (_) { process.exit(0); }
  let toolInput = null;
  try { toolInput = JSON.parse(raw).tool_input; } catch (_) { process.exit(0); }
  const fp = (toolInput && (toolInput.file_path || toolInput.filePath)) || toolInput.notebook_path || '';
  if (!fp || !isProtected(fp)) process.exit(0);
  denyEdit(fp);
} catch (e) {
  process.stderr.write(`[self_guard] ERROR: 自保护门禁自身故障，本次按崩溃安全放行（exit 0，不等于检查通过）——${e.stack || e.message}\n`);
  process.exit(0);
}
