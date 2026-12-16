# specs/ —— SDD 活工件

> 用途：功能级开发的 spec/plan/tasks 相位产物。**留仓库根**（兼容 Spec Kit/OpenSpec 根目录约定）。
> 结构：每个功能一个 `NNN-kebab-case/` 目录（spec.md / plan.md / tasks.md，可选 research.md / data-model.md / contracts/）。
> 生命周期：活工件在此；功能完成并合并后归档至 `docs/archive/specs/`。
> 流程：见 `.codebuddy/rules/sdd-workflow.md`；相位前先读根目录 constitution.md（直读，不 @ 导入）。
> 编号：三位递增；`000-` 留给项目脚手架，业务功能从 `001-` 起编。
> 新建功能：复制 `_templates/` 三件套（spec/plan/tasks 格式模具）为起始骨架，删除模板内格式注释。
> 三端互通功能另复制 `_templates` 下的 contract.md 至本功能 contracts/ 目录，每契约一文件（契约先行 MUST 的配套）。
> 上游参照：github/spec-kit（MIT，153k★ 2026-12 口径）——四相位与模板结构的参照源；research/data-model/quickstart 等溢出模板按需生成不预置（plan.md 模板内有指引）。

> **last_reviewed: 2026-12-16**（活文档集统一要求，C4 守护；改内容时同步更新——本次 001 implement T4 完成（PR #76）：状态行 4/13 同步（i18n 框架层+SWR 全局配置，dayjs 显式钉版+t() 官方完整类型模式+agent-browser 四态走查）；上一轮 T3 路由骨架完成（PR #75）；再上一轮 T2 fetch client 完成（PR #74，T3/T5 回跳口径修正））
> 状态：000-scaffolding spec/plan/tasks 三件套均已过评审门（Approved，PR #19/#22/#25）；**implement 相位 19/19 任务全部完成（2026-12-14）——T1 vendor PR #27 / T2 compose / T4 sql 导入 / T18 trailer 验证 / T3 后端首建 / T5 启动健康 / T6+T7 契约黄金文件+红绿 PR #41/#43 / T9+T11 类型管线+lint PR #46/#47 / T10 后端 lint PR #51 / T12+T13+T14 CI 双 job+契约红绿 PR #53 / T15 治理回填 implement 收口 / T16 @PermitAll 全仓审计（31 处逐条判定落 permitall-audit.md，处理项 3 条转 pending-rules 登记） / T17 isPathValid 控制字符拒绝（issue #1350 补丁+UPSTREAM 登记）/ T19 三坑断言（date-time 恒 string+required 映射+prop_name_scan.js 禁改名扫描，三路红绿闭环）**；FR-001~007 全收口（FR-008 文档级占位，切片 3 回填）。合并前事实性复审核记落 review-records/（coding-discipline 第 11 条，PR #44 立规——历份在档（以目录实数为准，不手写计数——第七轮去数字原则），目录见 specs/000-scaffolding/review-records/）；业务功能从 001 起编。001-admin-console：spec.md Approved（2026-12-16，PR #70 演进链+同日 plan 相位修正——FR-008 验证码退出范围挂"管理台上线部署前"，AJ-Captcha 滑块接入与"零新依赖"前提冲突，用户拍板）；plan.md Approved（2026-12-16，用户委托 agent 基于事实审视后确认——三轮打磨：registry 核查+四路成熟规范调研起草→证伪式复审修 P1×2（端口 48080 实锚、业务码 401 拦截落 CommonResult 解包层）+P2×3→终态逐断言核验；run_all 全绿；**同日 tasks 相位两注记**：D8 数据分工澄清（ProTable 管列表分页+SWR 管非分页数据）+i18n 框架层前移至登录页前——均用户拍板）；**tasks.md 已过用户评审门（2026-12-16，PR #72——13 任务（T1 依赖+代理→T13 收敛检查），六路成熟规范调研结论内嵌（antd 静态方法陷阱 holder 桥/401 并发单飞锁/loader 守卫模式确认/ProTable request 分管/i18n 前移/任务粒度口径））；implement 相位启动（2026-12-16）：T1 完成（PR #73）、T2 fetch client 完成（PR #74，含 T3/T5 回跳口径修正：loader redirect 无法携 location.state，统一 from query）、T3 路由骨架完成（PR #75，route.lazy 官方约定+种子 path 精确对齐+守卫/占位页/根错误边界）、T4 i18n 框架层+SWR 全局配置完成（PR #76，4/13——dayjs 显式钉版 1.11.23+dayjs locale/document.lang 副作用+i18next.d.ts 官方完整类型模式+SWRConfig fetcher 绑 T2 request，agent-browser 四态走查全过）**。**下一步：001 implement T5 起逐任务执行（每任务新会话）→ specs/002 口径底座（原切片 0 内容；数据源调研+决策闸门：data-model 相位前，[fact:data-source]）**。
