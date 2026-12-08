# 轻量计划：CI 全面骨架 + 成熟规范引入（2026-12-08）

> 小任务双轨之 plans/ 轨。任务完成后本文件移 docs/archive/。

## 目标

永久免费档下建立"全面 CI 骨架"：PR/push 触发四类机器检查（治理检查 run_all / 工作流自审 actionlint+zizmor / 秘密扫描 gitleaks / 依赖治理 Dependabot），加 SECURITY.md + CODEOWNERS 成熟社区文件。PR 模板"run_all 全绿"条目从自证变机器证。

## 验收标准

1. `node checks/run_all.js` 本地全绿（钉版本 0.1.2 后复跑无回归）。
2. PR 上 `gh pr checks` 三 job 全绿（checks / audit / gitleaks）。
3. 合并后 main push 触发同一 workflow 且绿；下周一 schedule 首跑全历史 gitleaks 扫描。
4. `node checks/doc_consistency.js` 0 error（README/CODEBUDDY/ADR 003/CHANGELOG 同步完整）。
5. ADR 003 增补一如实记录永久免费档口径（远程红绿可见，强制靠本地三层）。

## 范围

- 新建：`.github/workflows/ci.yml`、`.github/workflows/security-weekly.yml`、`.github/dependabot.yml`、`.github/SECURITY.md`、`.github/CODEOWNERS`。
- 修改：`checks/run_all.js`（钉版本）、`README.md`、`CODEBUDDY.md`、`docs/decisions/003-commit-push-workflow.md`、`CHANGELOG.md`。
- 落档：memory/decisions.md 3 行、memory/pending-rules.md 待办 #3 加注。
- 刻意不做（挂 000-scaffolding 或按需）：ESLint/husky/commitlint、npm+maven 生态 Dependabot、OWASP/Trivy、CodeQL、CONTRIBUTING/CODE_OF_CONDUCT（等价内容已由 CODEBUDDY/README/sdd-workflow 承载）、Scorecard、semantic-release。
