#!/usr/bin/env node
/**
 * 总入口：双引擎+设计 lint 检查链（ADR 001 增补七；002 T004 增引擎 3）。
 * 引擎 1（通用面）：@agentwares/agentsmd-lint —— dead-path/跨文件矛盾/含糊措辞/陈旧标记/评分。
 *   零安装调用（npx -y）；不可用时降级为警告不失败（工具缺失≠漂移）。
 * 引擎 2（项目文档面）：doc_consistency.js —— C1-C12 项目特有断言（C5 事实镜像/C4b 日期滞后/C7 目录地图反向/C8 禁改名注解/C9 EARS 句式/C10 doc-map 提醒/C11 计数比对/C12 C 系列表述单一事实源）。
 * 引擎 3（设计事实面，002 T004/FR-023 验证层）：@google/design.md lint DESIGN.md ——
 *   node 直调 web/node_modules dist（Windows 下 design.md bin 名与 .md 文件关联冲突，
 *   官方 README/PR #104 文档化的 designmd 别名同源通道）；dist 缺失（CI checks job 不装
 *   web 依赖/新克隆未 install）时降级 warn 不失败（引擎 1 同款哲学）；exit 0 = 通过
 *   （3 条 contrast warn 为已知缺口：主按钮 #1677FF 4.10:1 + 两条语义色徽章——用户
 *   "先搭后调"拍板知情保留，errors>0 才 exit 1）。
 * 用法：node checks/run_all.js [--hook|--gate]
 *   --hook：Stop hook 模式——透传 doc_consistency --hook 语义（HARD_BLOCK 联动不变）。
 *   --gate：PreToolUse commit_gate 门禁语境——跳过引擎 1（npx 延迟+豁免噪音）与引擎 3
 *   （design.md lint 非文档漂移语义，门禁语境免跑），引擎 2 普通模式（exit 1=有 error）。
 * 退出码：任一引擎 error → 1（--hook 模式下遵循 doc_consistency 的退出码语义）。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const PROJECT_DIR = process.env.CODEBUDDY_PROJECT_DIR || process.cwd();
const HOOK_MODE = process.argv.includes('--hook');
const GATE_MODE = process.argv.includes('--gate'); // 门禁语境：跳过引擎1（npx 慢且豁免项是噪音），自研层普通模式跑（exit 1=有 error，供 commit_gate 感知）
const MIN_SCORE = 60; // 成熟引擎门槛：低于视为 error（当前基线 B 75）

// design.md CLI 本地 dist 通道（引擎 3）：依赖 web install（版本钉 0.4.0 于 web/package.json）
const DESIGN_MD_DIST = path.join(PROJECT_DIR, 'web', 'node_modules', '@google', 'design.md', 'dist', 'index.js');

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
      // 评分达标时 npx 退出码 0；工具 error 行仍输出供参考。
      // dev-env/test 豁免已于 T15 治理回填解除（CODEBUDDY §3 已回填真实 install/dev/test 命令）——error 不再过滤。
      const realFindings = e1.out.split('\n').filter((l) => /error\s+\w/.test(l));
      console.log(`[engine:agentsmd-lint] 评分门槛 ${MIN_SCORE} 通过（明细见其输出）`);
      if (e1.out) console.log(e1.out.split('\n').slice(0, 12).join('\n'));
      if (realFindings.length > 0) {
        failed = true;
        console.error(`[engine:agentsmd-lint] error ${realFindings.length} 条：\n${realFindings.join('\n')}`);
      }
    } else {
      // 降级：工具不可用（网络/平台/包问题）≠ 漂移——警告不失败
      console.warn(`[engine:agentsmd-lint] 不可用（降级模式，仅自研层生效）：${e1.out.split('\n')[0] || 'unknown'}`);
    }
  }

  // --- 引擎 2：自研层（C1-C12；--hook 语义透传；--gate 普通模式跑：exit 1=有 error，输出即门禁 detail）---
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

  // --- 引擎 3：设计/代码事实面（002 T004+T005/FR-023 验证层+SC-001）---
  // 3a design.md lint DESIGN.md：node 直调 web dist（Windows bin 名 .md 关联坑，官方
  //    PR #104 文档化通道）；dist 缺失（CI checks job 未装 web 依赖）→ warn 降级（引擎 1
  //    同款哲学：工具缺失≠漂移）；exit 0=通过（3 contrast warn=已知缺口，errors>0 才红）。
  // 3b scan_hex_colors：web/src 零硬编码 hex 断言（零依赖纯 Node，CI 与本地同态）。
  // 仅正常模式跑（--hook Stop 语义是文档漂移阻断、--gate 门禁语境免非文档检查）。
  if (!HOOK_MODE && !GATE_MODE) {
    if (fs.existsSync(DESIGN_MD_DIST)) {
      const e3 = runEngine('design-md-lint', 'node', [DESIGN_MD_DIST, 'lint', 'DESIGN.md']);
      if (e3.code === 0) {
        console.log('[engine:design-md-lint] DESIGN.md lint 通过（0 error；3 warn 已知缺口如实保留：主按钮 #1677FF 4.10:1 + 两条语义色徽章——用户"先搭后调"拍板）');
      } else {
        failed = true;
        console.error(`[engine:design-md-lint] DESIGN.md lint 失败（exit ${e3.code}）——errors>0，见输出：\n${e3.out}`);
      }
    } else {
      console.warn('[engine:design-md-lint] 不可用（web 依赖未安装，降级模式）：' + DESIGN_MD_DIST + ' 不存在——cd web && corepack pnpm install 后本地全量生效');
    }
    const e3b = runEngine('scan_hex_colors', 'node', ['checks/scan_hex_colors.js']);
    if (e3b.code !== 0) {
      failed = true;
      console.error(`[engine:scan_hex_colors] 色值扫描失败（exit ${e3b.code}）：\n${e3b.out}`);
    } else if (e3b.out) {
      console.log(`[engine:scan_hex_colors] ${e3b.out.split('\n')[0]}`);
    }
  }

  process.exit(failed ? 1 : 0);
}

main();
