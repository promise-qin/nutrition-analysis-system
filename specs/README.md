# specs/ —— SDD 活工件

> 用途：功能级开发的 spec/plan/tasks 相位产物。**留仓库根**（兼容 Spec Kit/OpenSpec 根目录约定）。
> 结构：每个功能一个 `NNN-kebab-case/` 目录（spec.md / plan.md / tasks.md，可选 research.md / data-model.md / contracts/）。
> 生命周期：活工件在此；功能完成并合并后归档至 `docs/archive/specs/`。
> 流程：见 `.codebuddy/rules/sdd-workflow.md`；相位前先读根目录 constitution.md（直读，不 @ 导入）。
> 编号：三位递增；`000-` 留给项目脚手架，业务功能从 `001-` 起编。
> 新建功能：复制 `_templates/` 三件套（spec/plan/tasks 格式模具）为起始骨架，删除模板内格式注释。
> 三端互通功能另复制 `_templates` 下的 contract.md 至本功能 contracts/ 目录，每契约一文件（契约先行 MUST 的配套）。
> 上游参照：github/spec-kit（MIT，153k★ 2026-12 口径）——四相位与模板结构的参照源；research/data-model/quickstart 等溢出模板按需生成不预置（plan.md 模板内有指引）。

> **last_reviewed: 2026-12-14**（活文档集统一要求，C4 守护；改内容时同步更新）
> 状态：000-scaffolding spec/plan/tasks 三件套均已过评审门（Approved，PR #19/#22/#25）；implement 相位任务 T1-T15 已完成 15/19（T1 vendor PR #27 / T2 compose / T4 sql 导入 / T18 trailer 验证 / T3 后端首建 / T5 启动健康 / T6+T7 契约黄金文件+红绿 PR #41/#43 / T9+T11 类型管线+lint PR #46/#47 / T10 后端 lint PR #51 / T12+T13+T14 CI 双 job+契约红绿 PR #53 / **T15 治理回填 2026-12-14——CODEBUDDY §3 真实命令全链实跑回填+frontend-web 正文填充+run_all 豁免解除（agentsmd-lint 75/B→100/A）+SBOM 闭包核对+scaffolding-000 翻 decided C6 清光，implement 相位收口，FR-001~FR-007 全部完成**）；**P1/P2/P3 用户故事全部收口，000-scaffolding 主体实建完成**。余审计遗留 T16（@PermitAll 清单化核对）/T17（isPathValid 补丁）/T19（三坑断言）三任务解锁待做（每任务新会话）；合并前事实性复审核记落 review-records/（coding-discipline 第 11 条，PR #44 立规——历份在档（以目录实数为准，不手写计数——第七轮去数字原则），目录见 specs/000-scaffolding/review-records/）；业务功能从 001 起编。
