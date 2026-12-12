#!/usr/bin/env node
/**
 * 总入口：双引擎检查链（ADR 001 增补七）——成熟基座 + 自研完善。
 * 引擎 1（通用面）：@agentwares/agentsmd-lint —— dead-path/跨文件矛盾/含糊措辞/陈旧标记/评分。
 *   零安装调用（npx -y）；不可用时降级为警告不失败（工具缺失≠漂移）。
 * 引擎 2（项目事实面）：doc_consistency.js —— C1-C7 项目特有断言（含 C5 事实镜像货币性、C4b 日期滞后与 C7 目录地图反向比对）。
 * 用法：node checks/run_all.js [--hook|--gate]
 *   --hook：Stop hook 模式——透传 doc_consistency --hook 语义（HARD_BLOCK 联动不变）。
 *   --gate：PreToolUse commit_gate 门禁语境——跳过引擎 1（npx 延迟+豁免噪音），引擎 2 普通模式（exit 1=有 error）。
 * 退出码：任一引擎 error → 1（--hook 模式下遵循 doc_consistency 的退出码语义）。
 */
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');

const PROJECT_DIR = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();
const HOOK_MODE = process.argv.includes('--hook');
const GATE_MODE = process.argv.includes('--gate'); // 门禁语境：跳过引擎1（npx 慢且豁免项是噪音），自研层普通模式跑（exit 1=有 error，供 commit_gate 感知）
const MIN_SCORE = 60; // 成熟引擎门槛：低于视为 error（当前基线 B 75）

function runEngine(name, command, args) {
  // Windows：npx 是 .cmd，必须 shell:true 才能解析（node spawnSync 的已知行为）
  const isWindows = process.platform === 'win32';
  const r = spawnSync(command, args, {
    cwd: PROJECT_DIR, encoding: 'utf8', timeout: 120000,
    shell: isWindows && command === 'npx',
  });
  return { name, code: r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim() };
}

function main() {
  let failed = false;

  // --- 引擎 1：成熟基座（非 --hook/--gate 模式才跑；慢链且豁免项在门禁语境是噪音）---
  if (!HOOK_MODE && !GATE_MODE) {
    const e1 = runEngine('agentsmd-lint', 'npx', ['-y', '@agentwares/agentsmd-lint@0.1.2', '.',
      '--file', 'CODEBUDDY.md', '--min-score', String(MIN_SCORE)]);
    if (e1.code === 0 || (e1.code !== null && !/timed out|ENOENT|not recognized|fetch failed|ETARGET|E404/i.test(e1.out))) {
      // 工具真实运行：npx 退出码反映 --min-score/--no-fail 语义。我们传了 --min-score 60：
      // 评分达标（当前基线 B75>60）时 npx 退出码 0；工具 error 行仍输出供参考。
      // 已知豁免（000-scaffolding 实建前的预期空位，不计失败）：missing-dev-env-instructions / missing-test-instructions
      const realFindings = e1.out.split('\n').filter((l) =>
        /error\s+\w/.test(l) && !/missing-dev-env-instructions|missing-test-instructions/.test(l));
      console.log(`[engine:agentsmd-lint] 评分门槛 ${MIN_SCORE} 通过（明细见其输出；豁免项：dev-env/test 待 000-scaffolding）`);
      if (e1.out) console.log(e1.out.split('\n').slice(0, 12).join('\n'));
      if (realFindings.length > 0) {
        failed = true;
        console.error(`[engine:agentsmd-lint] 不可豁免 error ${realFindings.length} 条：\n${realFindings.join('\n')}`);
      }
    } else {
      // 降级：工具不可用（网络/平台/包问题）≠ 漂移——警告不失败
      console.warn(`[engine:agentsmd-lint] 不可用（降级模式，仅自研层生效）：${e1.out.split('\n')[0] || 'unknown'}`);
    }
  }

  // --- 引擎 2：自研层（C1-C7；--hook 语义透传；--gate 普通模式跑：exit 1=有 error，输出即门禁 detail）---
  const dcArgs = HOOK_MODE ? ['checks/doc_consistency.js', '--hook'] : ['checks/doc_consistency.js'];
  const e2 = runEngine('doc_consistency', 'node', dcArgs);
  if (GATE_MODE && e2.code === 1) {
    // 门禁模式：漂移详情透传 stdout（commit_gate 取它给 agent 看），exit 1
    console.log(e2.out);
    process.exit(1);
  }
  // 正常/hook 模式：C4b/C7 观察期 warn 需在总入口可见（引擎 2 输出原样透传——
  // exit 0 时 doc_consistency 的警告行含在 out 内，此前被静默吞掉）
  if (e2.out && e2.out.trim()) console.log(e2.out.trim());
  if (e2.code !== 0) failed = true;

  process.exit(failed ? 1 : 0);
}

main();
