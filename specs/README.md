# specs/ —— SDD 活工件

> 用途：功能级开发的 spec/plan/tasks 相位产物。**留仓库根**（兼容 Spec Kit/OpenSpec 根目录约定）。
> 结构：每个功能一个 `NNN-kebab-case/` 目录（spec.md / plan.md / tasks.md，可选 research.md / data-model.md / contracts/）。
> 生命周期：活工件在此；功能完成并合并后归档至 `docs/archive/specs/`。
> 流程：见 `.codebuddy/rules/sdd-workflow.md`；相位前先读根目录 constitution.md（直读，不 @ 导入）。
> 编号：三位递增；`000-` 留给项目脚手架，业务功能从 `001-` 起编。
> 新建功能：复制 `_templates/` 三件套（spec/plan/tasks 格式模具）为起始骨架，删除模板内格式注释。
> 三端互通功能另复制 `_templates` 下的 contract.md 至本功能 contracts/ 目录，每契约一文件（契约先行 MUST 的配套）。
> 上游参照：github/spec-kit（MIT，153k★ 2026-12 口径）——四相位与模板结构的参照源；research/data-model/quickstart 等溢出模板按需生成不预置（plan.md 模板内有指引）。

> **last_reviewed: 2026-12-09**（活文档集统一要求，C4 守护；改内容时同步更新）
> 状态：000-scaffolding spec/plan/tasks 三件套均已过评审门（Approved，PR #19/#22/#25）；implement 相位进行中——T1 已完成（PR #27：subtree vendor 芋道到 server/ + 杂项清理 + UPSTREAM 溯源）；下一动作 T2（compose）/T3（后端首建，T1 已解锁，每任务新会话）；业务功能从 001- 起编。
