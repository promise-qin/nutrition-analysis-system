# 安全政策

> 本文件按 GitHub 安全政策（Security policy）标准结构编写；所在目录 `.github/` 使其在仓库
> Security 标签页自动展示（GitHub community health files 机制）。

## 支持的版本

| 版本 | 支持状态 |
| --- | --- |
| 预发布（开发中） | :white_check_mark: 安全修复接受 |

> 项目处于治理与脚手架阶段（000-scaffolding 实建进行中，相位进度见 specs/README.md 活状态行；无对外发布版本）；首个发布版起
> 本表按 SemVer 补充支持矩阵。

## 报告漏洞

**私有仓库，请勿在公开 Issue 中报告安全漏洞。**

- 报告渠道：通过 GitHub 私有安全公告提交——
  `https://github.com/promise-qin/nutrition-analysis-system/security/advisories/new`
- 不接受渠道：公开 Issue、PR、Discussions、任何公开渠道。
- 响应预期：72 小时内确认收到。

## 处置流程

1. **先轮转，后清理**：确认任何密钥/凭证已泄露时，立即轮转受影响凭证——删除 commit
   无效，凭证已暴露（与 `.codebuddy/rules/safety.md` 红线一致：泄露入库即永久暴露，
   AI 辅助提交泄密率约为人工 2 倍，GitGuardian 2026）。
2. 评估影响面：泄露凭证的权限范围、暴露时间窗、可能的访问记录。
3. 修复与验证：修复根因后，通过 PR 流程合入；秘密扫描（gitleaks CI job）确认无残留。
4. 历史清理（可选）：凭证已轮转失效后，如仍有需要可用 `git filter-repo` 清理历史——
   但这不能替代轮转，且需所有协作者重新克隆。
