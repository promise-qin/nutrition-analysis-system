---
description: SDD 工作流：功能级开发的相位流程（specify→plan→tasks→implement）。启动新功能开发或收到功能需求时使用。
alwaysApply: false
enabled: true
---

# SDD 工作流（agent-requested）

> 理由：SDD 适合中大型/功能级任务（Uvik 基准 +10pp 质量）；小任务走 plans/ 轻量双轨，不强制全链。

## 0. 相位前置
<!-- 要点：先读根目录 constitution.md（直接读文件，不用 @ 导入）；检查 specs/ 已有编号避免冲突 -->

## 1. specify 相位
<!-- 要点：specs/NNN-kebab/spec.md；写要建什么/为什么；模糊处标 [NEEDS CLARIFICATION]；可并行项标 [P] -->

## 2. plan 相位
<!-- 要点：spec.md 技术方案化；技术栈约束/架构/数据模型；可选 research.md、data-model.md、contracts/ -->

## 3. tasks 相位
<!-- 要点：tasks.md 拆小步；每任务带 → verify: [checks/xxx 或具体命令]；依赖排序 -->

## 4. implement 相位
<!-- 要点：逐任务实现+勾选；每任务新会话防上下文污染；diff 回溯到 spec -->

## 5. 归档
<!-- 要点：功能完成并合并后，spec 目录移入 docs/archive/specs/ -->
