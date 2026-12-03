# specs/ —— SDD 活工件

> 用途：功能级开发的 spec/plan/tasks 相位产物。**留仓库根**（兼容 Spec Kit/OpenSpec 根目录约定）。
> 结构：每个功能一个 `NNN-kebab-case/` 目录（spec.md / plan.md / tasks.md，可选 research.md / data-model.md / contracts/）。
> 生命周期：活工件在此；功能完成并合并后归档至 `docs/archive/specs/`。
> 流程：见 `.codebuddy/rules/sdd-workflow.md`；相位前先读根目录 constitution.md（直读，不 @ 导入）。
> 编号：三位递增；`000-` 留给项目脚手架，业务功能从 `001-` 起编。
> 新建功能：复制 `_templates/` 三件套（spec/plan/tasks 格式模具）为起始骨架，删除模板内格式注释。
> 状态：空——待技术栈拍板后从 000-scaffolding 起。
