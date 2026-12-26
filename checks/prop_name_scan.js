#!/usr/bin/env node
/**
 * 禁改名注解扫描（docs/archive/specs/000-scaffolding T19③ 三坑断言之 3 / plan C 坑 3 / ADR 002 决策 6；
 * 2026-12-14 入链 doc_consistency 挂 C8，用户拍板：模块复用 / error 档 / CI 浅克隆 fail-open）。
 *
 * 用途：扫描自建代码中序列化改名注解（@JsonProperty / @JSONField 的 name/value 属性），
 * 注解名与字段名不一致即报错——三端契约互通的前提是"序列化名=字段名"（OpenAPI 生成与
 * Jackson/Fastjson 序列化共用字段名，改名注解会造成契约面与序列化面名字漂移）。
 *
 * 扫描范围（红线：vendored 存量不扫）：以 T1 vendor 引入 commit 为界，此后新增的 .java
 * 即自建代码。T1_SQUASH_COMMIT = 1ee71f6cc4（PR #27 squash 合入 main 的 commit，
 * `git log --grep 'git-subtree-dir'` 实证其保留 subtree trailer）。
 *
 * 双形态（ESLint 规则"可独立跑可聚合跑"同型）：
 * - 模块：require 后调 collectRenameFindings(projectDir) —— C8 载体，返回结构化结果
 *   不打印不退出（doc_consistency 单进程单退出码聚合）；
 * - CLI：node checks/prop_name_scan.js —— 独立可跑（verify 步骤引用）。
 *
 * 结果状态：
 * - ok             正常扫描（findings 为命中清单，空=通过）
 * - git-unavailable git 历史不可用（CI 浅克隆 fetch-depth:1 下 git diff 锚点抛错属预期）
 *                 ——CLI 退出 0 / C8 warn（fail-open；原版此处是未捕获栈崩溃，入链时改进）
 * - empty-list     两路 git 均成功但清单空（T1 锚点失效）——fail-closed
 * - read-error     自建文件读取失败——fail-closed
 *
 * 测试注入（红绿可重复，C4b 的 DOC_CONSISTENCY_TODAY 同型）：
 * 环境变量 C8_FORCE_GIT_UNAVAILABLE=1 强制走 git-unavailable 分支（验证 fail-open）。
 *
 * CLI 退出码：0=通过（含 git fail-open）；1=发现改名注解；2=空清单/读失败（fail-closed）。
 * 红绿验证：临时在自建代码加 `@JsonProperty("别名") private String 字段名;` 形态反例
 * → 报红 → 复原 → 空集通过（两态实录见 docs/archive/specs/000-scaffolding/tasks.md T19 完成登记）。
 */
'use strict';

const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

// T1 vendor 引入锚点：此 commit 之前 server/ 内 .java 全部为 vendored，之后新增即自建
const T1_SQUASH_COMMIT = '1ee71f6cc4';

// 改名注解形态（覆盖 Jackson @JsonProperty 与 Fastjson2 @JSONField——vendored JsonUtils
// 主通道为 Jackson，fastjson2 为三方库兼容层，两形态同扫以策安全）：
//   @JsonProperty("别名")            —— 单参 value
//   @JsonProperty(value = "别名")    —— 显式 value
//   @JSONField(name = "别名")        —— fastjson 专属 name
//   以上均含全限定名形态（@com.fasterxml.jackson.annotation.JsonProperty(...)——未 import 直接内联时）
const ANNOTATION_PATTERN = /@(?:[\w.]+\.)?(JsonProperty|JSONField)\s*\(\s*(?:(?:value|name)\s*=\s*)?"([^"]+)"/;

// 字段声明（注解行之后的 private <Type> <fieldName>; —— palantir 格式化后保持单行）
const FIELD_PATTERN = /^\s*(?:private|protected|public)\s+(?:final\s+)?[\w.<>\[\], ?]+\s+(\w+)\s*(?:=[^;]*)?;/;

// 注解行与字段声明间允许的最大行距（中间隔其余注解行，如 @NotNull 等）
const FIELD_LOOKAHEAD = 5;

function selfAddedJavaFiles(projectDir) {
  // vendored 文件全部随 T1 进入；--diff-filter=A 取其后新增（自建）文件。
  // 两路合流：已提交新增（git diff）+ 工作区未跟踪 .java（未提交的自建新文件——
  // 红绿反例常打在工作区新文件上，缺此路即扫描盲区）。
  const committed = execSync(
    `git diff --name-only --diff-filter=A ${T1_SQUASH_COMMIT}..HEAD -- server/`,
    { encoding: 'utf8', cwd: projectDir }
  );
  const untracked = execSync('git ls-files --others --exclude-standard -- server/', {
    encoding: 'utf8',
    cwd: projectDir,
  });
  return new Set(
    [...committed.split('\n'), ...untracked.split('\n')]
      .map((l) => l.trim())
      .filter((l) => l.endsWith('.java'))
  );
}

function scanFile(projectDir, file) {
  const lines = fs.readFileSync(path.join(projectDir, file), 'utf8').split(/\r?\n/);
  const findings = [];
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(ANNOTATION_PATTERN);
    if (!match) continue;
    // 找后随首个字段声明（跳过紧邻的其余注解行——如 @NotNull 等）
    for (let j = i + 1; j < Math.min(i + 1 + FIELD_LOOKAHEAD, lines.length); j++) {
      const fieldMatch = lines[j].match(FIELD_PATTERN);
      if (fieldMatch) {
        if (match[2] !== fieldMatch[1]) {
          findings.push({ file, line: i + 1, annotation: match[1], name: match[2], fieldName: fieldMatch[1] });
        }
        break;
      }
      if (lines[j].trim() && !lines[j].trim().startsWith('@')) break; // 非注解非字段行（如方法声明）——本注解不作用于字段
    }
    // 未找到后随字段声明（如注解于 getter/方法上）：不判改名（方法级改名不属本断言语义）
  }
  return findings;
}

/**
 * 收集改名注解发现（模块主入口——C8 载体）。
 * @param {string} projectDir 项目根目录（调用方传入，不依赖运行 cwd）
 * @returns {{status: 'ok', fileCount: number, findings: Array<{file: string, line: number, annotation: string, name: string, fieldName: string}>}
 *   | {status: 'git-unavailable'} | {status: 'empty-list'} | {status: 'read-error', file: string, message: string}}
 */
function collectRenameFindings(projectDir) {
  if (process.env.C8_FORCE_GIT_UNAVAILABLE === '1') {
    return { status: 'git-unavailable' };
  }
  let files;
  try {
    files = selfAddedJavaFiles(projectDir);
  } catch (_) {
    // CI 浅克隆（fetch-depth:1）下 git diff 锚点抛错属预期；本地 git 异常同处置
    return { status: 'git-unavailable' };
  }
  if (files.size === 0) {
    return { status: 'empty-list' };
  }
  const findings = [];
  for (const file of files) {
    try {
      findings.push(...scanFile(projectDir, file));
    } catch (e) {
      return { status: 'read-error', file, message: e.message };
    }
  }
  return { status: 'ok', fileCount: files.size, findings };
}

// ---------- CLI 形态（require.main 守卫——被 require 时不执行） ----------
function main() {
  const projectDir = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();
  const result = collectRenameFindings(projectDir);
  if (result.status === 'git-unavailable') {
    console.error('[prop_name_scan] warn: git 历史不可用（CI 浅克隆或 git 异常），跳过本扫描（fail-open，与 C8 档一致）');
    process.exit(0);
  }
  if (result.status === 'empty-list') {
    console.error('自建 Java 文件清单为空——git diff 锚点 ' + T1_SQUASH_COMMIT + ' 失效或扫描配置错误，请人工核查');
    process.exit(2);
  }
  if (result.status === 'read-error') {
    console.error(`无法读取 ${result.file}：${result.message}`);
    process.exit(2);
  }
  console.log(`扫描自建文件 ${result.fileCount} 个（锚点 ${T1_SQUASH_COMMIT}）：改名注解 ${result.findings.length} 处`);
  if (result.findings.length > 0) {
    console.error('禁改名红线（plan C 坑 3：序列化名=字段名）：');
    for (const f of result.findings) {
      console.error(`  ${f.file}:${f.line} @${f.annotation}("${f.name}") 改名字段 ${f.fieldName}（序列化名≠字段名）`);
    }
    process.exit(1);
  }
}

module.exports = { collectRenameFindings, T1_SQUASH_COMMIT };

if (require.main === module) {
  main();
}
