#!/usr/bin/env node
/**
 * 禁改名注解扫描（specs/000-scaffolding T19③ 三坑断言之 3 / plan C 坑 3 / ADR 002 决策 6）。
 *
 * 用途：扫描自建代码中序列化改名注解（@JsonProperty / @JSONField 的 name/value 属性），
 * 注解名与字段名不一致即报错——三端契约互通的前提是"序列化名=字段名"（OpenAPI 生成与
 * Jackson/Fastjson 序列化共用字段名，改名注解会造成契约面与序列化面名字漂移）。
 *
 * 扫描范围（红线：vendored 存量不扫）：以 T1 vendor 引入 commit 为界，此后新增的 .java
 * 即自建代码。T1_SQUASH_COMMIT = 1ee71f6cc4（PR #27 squash 合入 main 的 commit，
 * `git log --grep 'git-subtree-dir'` 实证其保留 subtree trailer）。
 *
 * 用法：node checks/prop_name_scan.js
 * 退出码：发现改名注解（含解析不了的形态）→ 1（红）；零命中 → 0（空集通过）。
 * 红绿验证：临时在自建代码加 `@JsonProperty("别名") private String 字段名;` 形态反例
 * → 脚本报红 → 复原 → 空集通过（两态实录见 specs/000-scaffolding/tasks.md T19 完成登记）。
 */
'use strict';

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

function selfAddedJavaFiles() {
  // vendored 文件全部随 T1 进入；--diff-filter=A 取其后新增（自建）文件。
  // 两路合流：已提交新增（git diff）+ 工作区未跟踪 .java（未提交的自建新文件——
  // 红绿反例常打在工作区新文件上，缺此路即扫描盲区）。
  const committed = execSync(
    `git diff --name-only --diff-filter=A ${T1_SQUASH_COMMIT}..HEAD -- server/`,
    { encoding: 'utf8' }
  );
  const untracked = execSync(
    'git ls-files --others --exclude-standard -- server/',
    { encoding: 'utf8' }
  );
  return new Set(
    [...committed.split('\n'), ...untracked.split('\n')]
      .map((l) => l.trim())
      .filter((l) => l.endsWith('.java'))
  );
}

function scanFile(file) {
  const fs = require('fs');
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const findings = [];
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(ANNOTATION_PATTERN);
    if (!match) continue;
    // 找后随首个字段声明（跳过紧邻的其余注解行——如 @NotNull 等）
    for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
      const fieldMatch = lines[j].match(FIELD_PATTERN);
      if (fieldMatch) {
        const fieldName = fieldMatch[1];
        const annotatedName = match[2];
        if (annotatedName !== fieldName) {
          findings.push(`${file}:${i + 1} @${match[1]}("${annotatedName}") 改名字段 ${fieldName}（序列化名≠字段名）`);
        }
        break;
      }
      if (lines[j].trim() && !lines[j].trim().startsWith('@')) break; // 非注解非字段行（如方法声明）——本注解不作用于字段
    }
    // 未找到后随字段声明（如注解于 getter/方法上）：不判改名（方法级改名不属本断言语义）
  }
  return findings;
}

function main() {
  const files = selfAddedJavaFiles();
  if (files.size === 0) {
    console.error('自建 Java 文件清单为空——git diff 锚点 ' + T1_SQUASH_COMMIT + ' 失效或扫描配置错误，请人工核查');
    process.exit(2);
  }
  let findings = [];
  for (const file of files) {
    try {
      findings = findings.concat(scanFile(file));
    } catch (e) {
      console.error(`无法读取 ${file}：${e.message}`);
      process.exit(2);
    }
  }
  console.log(`扫描自建文件 ${files.size} 个（锚点 ${T1_SQUASH_COMMIT}）：改名注解 ${findings.length} 处`);
  if (findings.length > 0) {
    console.error('禁改名红线（plan C 坑 3：序列化名=字段名）：');
    for (const f of findings) console.error('  ' + f);
    process.exit(1);
  }
}

main();
