# 待定事实登记处（open-facts.md）

> 用途：登记"尚未定案、定案后需传播到所有引用者"的事实。文档中引用待定事实一律写 `[fact:<id>]` 标记，**禁写"待 X 后 Y"散文承诺**——决策落地时 C6 检查顺标记找出全部引用者，不再靠记性。
> 与 pending-rules 分工：本表记"事实的状态"（某事定了没有、定在哪）；pending-rules 记"要做的事"。
> 机制：`checks/doc_consistency.js` C6 读本表——`[fact:id]` 标记所在句含悬空词（待/未定/拍板）而本表状态为 `decided` → error；`id` 不在本表 → error。
> 决策落地标准动作：①本表状态改 `decided` + 填决策落点/日期 ②跑 `node checks/doc_consistency.js` ③C6 红出所有引用者，逐个改为指向决策落点。

<!-- 表格式固定（C6 解析）：| id | 事实 | 状态 | 决策落点 | 决策日期 |；状态仅限 open / decided -->

| id | 事实 | 状态 | 决策落点 | 决策日期 |
|---|---|---|---|---|
| tech-stack | 技术栈选型（后端/前端/桌面/小程序） | decided | docs/decisions/002-tech-stack.md | 2026-12-04 |
| scaffolding-000 | 000-scaffolding 脚手架是否已实建（业务工程命令/端级规则正文/lint 入口/hooks 代码维度均挂此事实） | decided | CODEBUDDY §3（真实命令回填，T15）+ .codebuddy/rules/frontend-web.md（正文填充）+ specs/README.md 活状态行 | 2026-12-14 |
| data-source | 营养数据源（开发期占位数据 + 目标数据源字段结构） | open | 触发挂 specs/005 营养口径底座 data-model 相位前（2026-12-28 顺延：004 让位生产化清理——用户拍板插队；2026-12-25 顺延：003 让位前端基座——ADR 004；2026-12-18 顺延：002 让位 UI 设计） | — |
| data-license | 营养数据商用授权路径 | open | — | — |
| mini-program-scheme | 小程序扫码看报告功能点级方案（鉴权/医疗类目/同意/审计） | open | — | — |
| body-composition-iface | 体成分程序厂商接口形态与集成方案 | open | — | — |
| mini-program-multi-platform | 小程序双端架构（原生双写 vs 迁 Taro） | open | — | — |
| repo-visibility | 仓库可见性公开窗口（结束时改回私有） | open | 触发：项目结束时（用户 2026-12-26 指令——公开目的为让 CI 生效；项目收尾时执行 `gh repo edit --visibility private --accept-visibility-change-consequences` 后本表翻 decided） | — |

<!-- last_reviewed: 2026-12-28（data-source 触发行改指 005 档——004 让位生产化清理） -->
