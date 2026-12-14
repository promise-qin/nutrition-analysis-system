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
> 状态：000-scaffolding spec/plan/tasks 三件套均已过评审门（Approved，PR #19/#22/#25）；implement 相位进行中——T1（PR #27）、T2（compose 双服务，2026-12-10 verify 双 healthy+冒烟通过）、T4（官方 sql 导入 MySQL 8.4 兼容性首跑通过，2026-12-11 表数 59=48+11+utf8mb4 字节级验证，plan 风险 8 关闭）、T8（前端工程骨架 web/，2026-12-11 install/build/typecheck 全绿+dev 冒烟 200）、T18（trailer 可寻验证，2026-12-11 首查命中 PR #27 squash message 留存，免兜底③）、T3（后端首建，2026-12-12 BUILD SUCCESS 1m41s/21 模块全绿，enforcer 3.5.0 锚 JDK 21 落地，java.version 升 21，mvnw 不存在锚本机 mvn）、T5（后端启动与健康检查，2026-12-12 verify 三条全绿：actuator health UP/停 compose 可读诊断/18080 端口覆盖，actuator 依赖落 yudao-server pom）、T6+T7（OpenApiSpecTest 黄金文件+契约断言红绿，2026-12-12 PR #41——键序排序 P1 失实经合并后复审发现并修复（PR #43：treeToValue 真排序+重导黄金文件+verify 命令定型补 surefire 标志），复审核记见 review-records/PR-41.md）、T9+T11（前端契约类型生成管线+lint，2026-12-12 同会话顺跑，PR #46——openapi-typescript 7.13.0 gen:api/check:api（--check 补全"漏 regen"断言）/typecheck 三命令全绿+红绿三态实录（check:api exit 1 漏regen 实证原文笔误、typecheck exit 2 字段断裂、复绿）；ESLint flat（create-vite 官方 --eslint 模板形态）+Prettier 红绿双层实录；pnpm 供应链策略插曲处置：eslint 锁 ~10.16.0+overrides eslint-scope 9.1.2。另 PR #47 轻量小任务启用 noUncheckedIndexedAccess（openapi-typescript 官方推荐））已完成；**P1 用户故事（双工程可构建可启动）已收口，P2 契约管线前端面就绪**。T10（后端 lint，2026-12-14 完成：Spotless 3.12.0+palantir 2.103.0/Checkstyle 3.6.0+core 14.5.0，includes 白名单仅自建代码，红绿双层实录+T6 平台耦合 bug[Jackson CRLF/LF]顺带修复——T12/T15 双解锁））；**P1/P2 用户故事均收口（后端 lint 入位，FR-004 双端完成）**。T12+T13+T14 已完成（2026-12-14，PR #53——CI backend/frontend 双 job 首跑零迭代绿[端口同构+digest 钉版+pnpm/setup 单步 action]+T14 契约破坏性变更 CI 红绿两态实录，FR-007 收口）。下一动作 T15（治理回填，implement 收尾）/T16/T17/T19（审计遗留均解锁——每任务新会话）；合并前事实性复审核记落 review-records/（coding-discipline 第 11 条，PR #44 立规——历份在档（以目录实数为准，不手写计数——第七轮去数字原则），目录见 specs/000-scaffolding/review-records/）；业务功能从 001- 起编。
