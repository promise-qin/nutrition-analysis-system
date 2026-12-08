# Feature: 000-scaffolding（项目脚手架）

<!-- last_reviewed: 2026-12-08 -->

## 用户故事

As a 项目所有者，I want 一个可构建、可验证的双工程骨架（芋道 Java 后端 + React 前端），so that 从切片 0（口径底座）起的业务开发全部叠加在真实工程上，而不是停留在纸面规划。

As a AI 编码助手，I want 真实的 build/dev/lint/test 命令回填到 CODEBUDDY.md §3，so that 每次对话自动注入的指令可信，杜绝幽灵命令。

As a 开发者，I want OpenAPI 契约管线闭环（构建期落盘 → 前端类型生成 → CI 强制同步），so that 双语言栈的类型断裂在 CI 层被拦截，而不是静默漂移（ADR 002 后果①）。

## 功能需求

- **FR-1**：后端工程骨架
  - 需求：芋道 RuoYi-Vue-Pro 以明确形态引入（引入形态见开放问题 Q2），Maven 工程可编译、可启动，springdoc 能产出 OpenAPI spec
  - 验收标准：后端构建命令成功；OpenAPI spec 文件产出可被 FR-3 管线消费（具体命令在 tasks 相位定）
- **FR-2**：前端工程骨架
  - 需求：React + antd 6 + ProComponents + Vite SPA（ADR 002 决策 2，ProComponents 版本链锁定纪律随行），pnpm 独立工程（决策 9），dev/build/typecheck 可用
  - 验收标准：dev 起本地服务；build 产出产物；typecheck 零错误
- **FR-3**：OpenAPI 契约管线
  - 需求：spec 构建期落盘（不依赖服务启动）→ openapi-typescript 生成前端类型（产物 gitignore、挂 build 依赖）→ CI 断言同步；ADR 002 决策 6 三大坑预防落地（date-time 统一 string、springdoc 强制 required、禁用改名注解）
  - 验收标准：改后端接口而不同步前端类型时 CI 红；生成产物不出现在 git status
- **FR-4**：lint 入口
  - 需求：前端 ESLint flat config + 格式化；后端静态检查（选型见开放问题 Q3）
  - 验收标准：空骨架上 lint 通过；故意引入一处违规时非零退出（红绿验证）
- **FR-5**：本地开发环境
  - 需求：docker compose 起 MySQL+Redis（ADR 002 决策 8 起步口径），后端连库启动通过健康检查
  - 验收标准：compose up 后后端健康端点返回正常
- **FR-6**：治理回填（解锁 [fact:scaffolding-000]）
  - 需求：CODEBUDDY §3 回填真实命令；agentsmd-lint 的 dev-env/test 豁免解除；端级规则正文按真实命令填充（frontend-web 必做；desktop/mobile 范围随 Q1 壳决策）；Stop/PreToolUse hook 的代码维度检查接线（以真实命令为锚，挂接点在 plan 相位定）；README/CODEBUDDY 目录地图同步新工程结构
  - 验收标准：`node checks/run_all.js` 全绿且无既有豁免；implement 收尾时 `memory/open-facts.md` 的 scaffolding-000 翻 decided
- **FR-7**：CI 扩展
  - 需求：现有 ci.yml（治理/自审/秘密扫描）增加双工程构建 + 契约同步断言 job（ADR 002 决策 9：Runner 需同时有 JDK 与 Node；免费档口径——远程红绿可见、强制靠本地）
  - 验收标准：PR 上 CI 绿；FR-3 的破坏性变更场景 CI 红

## 非目标

- 任何业务功能与数据模型——含营养数据源、成分库 schema（切片 0；本相位禁止建模，防 USDA 占位结构先入为主导致换源返工）
- Electron 壳与小程序壳（倾向随切片 3 三端落地——待 Q1 拍板；若不进 000，desktop/mobile 端级规则填充显式改挂切片 3 触发）
- 同步引擎实装（切片 3；架构细节展开时点见 Q4）
- 芋道管理屏（租户/角色/菜单）的 React 重建（切片 2 B 端治理，ADR 002 后果④的 1-2 周成本在那里消化）
- 生产部署与境内云（compose 仅为本地开发环境）
- 首个业务 API 契约（属切片 0 三端契约骨架，本相位只通管线）

## 开放问题

- [NEEDS CLARIFICATION] Q1：Electron 壳/小程序壳是否进 000？——倾向不进：ADR 002 决策 9 原文"双工程并存起步"，壳是渲染层包装随切片 3 进更贴切片语义；代价是待办 #6 的 desktop/mobile 规则填充失去真实代码锚（需显式改挂切片 3）
- [NEEDS CLARIFICATION] Q2：芋道引入形态——整仓引入（子目录 vendor，保留升级通道）vs 模块裁剪（只取 yudao-framework/必需模块，diff 可读性优先）；影响后续芋道版本跟进方式与仓库体积
- [NEEDS CLARIFICATION] Q3：后端 lint/格式化选型（spotless + checkstyle? 芋道自带 code style 约定?）；前端 ESLint flat + Prettier 为默认建议
- [NEEDS CLARIFICATION] Q4：同步引擎架构细节（ADR 002 待办点名"000-scaffolding spec 细化"）——但实装在切片 3：000 只留接口占位，细节推迟至切片 3 spec 展开，是否偏离 ADR 002 待办原意（若推迟需在 ADR 002 待办行补注）
