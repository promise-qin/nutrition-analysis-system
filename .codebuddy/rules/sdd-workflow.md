---
description: SDD 工作流：功能级开发的相位流程（specify→plan→tasks→implement），每相位有产出物与评审门。启动新功能开发或收到功能需求时使用。
alwaysApply: false
enabled: true
last_reviewed: 2026-12-12
---

# SDD 工作流（agent-requested）

> 参照 Spec Kit 官方最小流程本地化（无 CLI，agent 依本规则直接执行相位）。**一次只跑一个相位，产出物经用户评审确认后才进下一相位。**
> 双轨：小任务/单行修复不强制全链，走 plans/ 轻量计划（判定见下）。

## 0. 相位前置

1. 读根目录 constitution.md（直接读文件，不用 @ 导入）。
2. 检查 specs/ 已有编号：**三位递增（000、001…），000 留给项目脚手架**。
3. 判定任务级别：功能级（新能力/跨模块/有验收面）→ SDD 全链；小任务（局部改动/口径明确）→ plans/ 双轨，**不装样子走全链**。
**防**：跳过宪法直接拍方案；小任务被流程拖慢（Uvik 基准：小任务重流程是纯负担）。

## 1. specify 相位

产出 `specs/NNN-kebab/spec.md`（从 `specs/_templates/` 复制起始骨架，官方对齐版）：要建什么、为什么。用户故事按 P1/P2/P3 优先级排序（每条带 Why + Independent Test + Given/When/Then 场景）+ Edge Cases + 功能需求（FR 三位编号，验收标准用 EARS 中文句式——六句型速查在模板注释内）+ 成功标准（SC 可测量）+ 假设 + 非目标；模糊处标 `[NEEDS CLARIFICATION]`（内嵌需求行）；可并行项标 `[P]`；技术选型不写 spec（HOW 归 plan/ADR）。
**评审门**：产出后停下，用户确认 spec 才进 plan。**防**：方向错误上全速前进。

## 2. plan 相位

产出 `specs/NNN-kebab/plan.md`（从 `specs/_templates/` 复制）：技术约束（栈/架构/数据/合规）→ 技术方案。契约变更同步 `contracts/`；需要时可加 research.md、data-model.md。
**评审门**：方案经用户确认才拆任务。**防**：实现中途才发现技术路线分歧。

## 3. tasks 相位

产出 `specs/NNN-kebab/tasks.md`（从 `specs/_templates/` 复制）：每任务一条，小到**单个会话内可实现并验证**；每条带 `→ verify: [checks/xxx 或具体命令]`；依赖排序（blocked by 标注），可并行标 `[P]`。
**防**：巨型任务无法验证、顺序错乱返工。

## 4. implement 相位

逐任务执行：**每任务新开会话**（防上下文污染）；完成即在 tasks.md 勾选；每步 diff 可回溯到 spec 条目（手术式修改验收）。
**任务级合并前复审（coding-discipline 第 11 条）**：`gh pr merge` 前完成事实性复审并落 `specs/NNN/review-records/PR-<N>.md` 核记（独立证伪+主线程亲验+P1 修复闭环）。
**收尾收敛检查（converge）**：实现完成后逐条对照 spec.md 的 FR——遗漏、偏差、降级如实列出，**不允许静默缺漏**（大声失败原则）；未收敛项修复或经用户确认豁免。
**防**：实现与规格漂移、"完成"掩盖缺口。

## 5. 归档

功能完成并合并后，spec 目录整体移入 `docs/archive/specs/`；CODEBUDDY.md 目录地图与 README 当次同步（文档纪律）。

## 6. 独立入口（非 SDD 相位）

- **bug 修复**：复现先行（见 testing.md 规则）；影响面大的 bug 评估是否反向补 spec（沉淀为规格而非仅修代码）。
- **想法评估**：值不值得做的不确定 idea——评估结论入 docs/decisions/（ADR），`go` 才转 specify，`kill` 也算有效产出。
**防**：把所有工作塞进同一条重流程。

## 已知陷阱

<!-- 维护规则：agent 同一错误第二次犯 → 此处记一行（日期+现象+规避法）。不预填。 -->
