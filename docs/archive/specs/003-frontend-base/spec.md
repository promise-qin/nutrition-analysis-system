# Feature Specification: 003-前端基座

<!-- last_reviewed: 2026-12-25 -->

**Status**: Approved（2026-12-25 用户评审批准——本会话逐节评审+架构换轨重审后拍板；开放问题①已闭合）
**Created**: 2026-12-25
**Feature Branch**: agent/003-specify
**Input**: 用户约束"严格要求不使用自研代码，全部引入成熟规范的实现"→ADR 004 选线引入 yudao-ui-admin-vue3（Vue3+Element Plus，vendor 进本仓替换现有 React 前端）

## 用户故事与测试

### 用户故事 1 - 基座在本仓就位可跑（Priority: P1）

As a 系统开发者，I want yudao-ui-admin-vue3 基座 vendor 进本仓 web/ 并可正常 dev/build，so that 后续所有前端功能开发都站在成熟基座上，基础设施零自研。

**Why this priority**：基座不可用则一切无从谈起；PoC 已在 CJK 拷贝路径实证五绿，本故事是把它变成仓库常态。

**Independent Test**：`cd web && pnpm install && pnpm dev` 起服 → admin/admin123 登录进入工作台 → 动态菜单渲染。

**Acceptance Scenarios**:
1. **Given** 本仓 CJK 路径（D:\膳食营养分析系统\web\）完成 install，**When** 执行 dev，**Then** dev 服务器起服且首页 HTML 与入口模块请求均 200（PoC 断言回归）
2. **Given** server 48080 活实例（local profile），**When** admin/admin123 登录，**Then** 登录成功跳工作台、动态菜单渲染（对接我方 DB）

### 用户故事 2 - 业务模块裁剪（Priority: P1）

As a 膳食营养系统的开发者，I want 裁掉基座自带的 18 个非目标业务模块（ai/bpm/crm/erp/fms/hrm/im/iot/mall/member/mes/mp/oa/pay/pms/report/wms 及 api 侧同名），so that 审读面收敛到本产品实际所需（system/infra 骨架+营养域），基座不携带无关负债。

**Why this priority**：裁剪是引入决策的核心收益（审读面 62 万行→约 5.6 万行量级）；不裁则 vendor 价值减半。

**Independent Test**：裁剪后 `ts:check` 与 `build` 双绿；grep 被裁模块名在 src/ 零残留引用；登录后菜单无被裁模块入口。

**Acceptance Scenarios**:
1. **Given** 裁剪完成，**When** 执行类型检查与构建，**Then** 两者均通过且无被裁模块断链报错
2. **Given** admin 登录后浏览菜单，**When** 查看全部菜单项，**Then** 无 ai/bpm/crm 等被裁模块入口（后端菜单数据需同步清理或前端过滤——plan 相位定方案）

### 用户故事 3 - 多标签页与设置面板开箱可用（Priority: P2）

As a B 端机构用户，I want 多标签页（keep-alive 状态保留）与设置面板（布局/主题/深色/水印）开箱即用，so that 跨页对照工作流与个性化外观无需任何自研代码。

**Why this priority**：一票项与体验项是选线动因本身；P2 因其在故事 1 成立即自动继承（基座原生），本故事是固化回归断言防裁剪误伤。

**Independent Test**：登录后表单页填一半→切标签→切回→状态保留；设置面板四能力操作生效。

**Acceptance Scenarios**:
1. **Given** 已登录且打开两个以上标签页，**When** 在表单页输入标记文本后切换标签再切回，**Then** 输入内容保留（PoC 断言回归）
2. **Given** 已登录，**When** 打开设置面板切换布局/主题色/深色/输入水印文字，**Then** 四者均即时生效且刷新后持久化

### 用户故事 4 - 治理链与 CI 接续（Priority: P2）

As a 本仓维护者，I want 治理链（lint/扫描/一致性检查）与 CI frontend job 在新基座上继续运转，so that 质量闸门不因换基座而失守。

**Why this priority**：治理链是本仓质量体系的地基；失守则后续所有 PR 无闸门。

**Independent Test**：`node checks/run_all.js` 全绿；CI frontend job 三步（install+类型/lint 检查+build）绿。

**Acceptance Scenarios**:
1. **Given** 基座就位且治理联动完成，**When** 执行 run_all，**Then** 四引擎全绿（scan_hex 白名单适配 .vue 后零红）
2. **Given** PR 推送，**When** CI 运行 frontend job，**Then** install/lint/build 步骤全部通过（命令映射到基座脚本形态）

### 用户故事 5 - 营养业务页落位预留（Priority: P3）

As a 营养功能开发者，I want `src/views/nutrition/` 目录骨架与菜单驱动机制说明就位，so that 004+ 业务功能 spec 起草时有明确落位点。

**Why this priority**：P3 因字段建模挂 [fact:data-source] 闸门（归 004-营养口径底座），本故事只留结构位不建页面。

**Independent Test**：目录存在+路由机制（后端菜单驱动动态注册）在 spec/plan 留档说明。

**Acceptance Scenarios**:
1. **Given** 基座裁剪完成，**When** 查看 src/views/，**Then** nutrition/ 目录骨架存在（空模块或 README 占位）

## Edge Cases

- pnpm 12 升级基座（基座钉 10.28.0）失败（install/dev/build 任一红）：**系统应**停下回报用户重拍，不静默降级回 10.x（ADR 004 既定纪律）
- 基座 `.env` 含 AES 密钥样例与默认租户配置：入库前**必须**模板化 `.env.example`（真实值不入库——安全红线）；`.env.example` 默认值含 `VITE_BASE_URL=http://127.0.0.1:48080`（非机密，与 CODEBUDDY §3 后端开发端口口径一致——2026-12-25 用户拍板"URL 入库、密钥占位"）；AES 密钥与默认租户配置一律占位符化
- 裁剪引发隐藏断链（动态组件 import/api 模块互引）：**若** ts:check 报断链，**系统应**按引用链反查修复（删对应路由映射/菜单 mock），禁止为通过检查恢复被裁模块
- 菜单数据与代码裁剪错配（DB 菜单含被裁模块 component 路径）：登录后 console 将报"未找到视图组件"（PoC 实见过 194 条）——plan 相位需定清理方案（SQL 清菜单或前端容错），spec 验收=登录后 console 零此类报错
- 上游同步（芋道月度发版）与裁剪版基座的冲突：本 spec 范围内**不处理**（advisory watch 长期循环待办既有），UPSTREAM.md 登记快照基线即可

## 功能需求

- **FR-001**（基座就位）：**当** web/ 目录完成基座 vendor 与依赖安装后，**系统应**在 CJK 路径下 dev 起服（首页与入口模块请求 200）且 admin 登录跳工作台
- **FR-002**（pnpm 统一）：**当** 前端工程以 pnpm 12.x 完成安装时，**系统应** install/dev/build 三绿（三绿=验收唯一口径，任一红即回报）
- **FR-003**（模块裁剪）：**当** 裁剪完成后，**系统应**在 src/ 内对 18 个被裁业务模块名零引用残留且 ts:check/build 双绿
- **FR-004**（菜单一致性）：**当** admin 登录后，**系统应**渲染菜单且 console 零"未找到视图组件"报错
- **FR-005**（多标签 keep-alive）：**当** 用户在表单页输入内容后切换标签页再切回时，**系统应**保留该输入内容
- **FR-006**（设置面板）：**若启用** 设置面板，**系统应**提供布局/主题色/深色/水印四项操作且即时生效、刷新持久化
- **FR-007**（env 安全）：**当** 基座文件入库时，**系统应**将含密钥样例的 env 文件模板化（.env 入 .gitignore，.env.example 入库）
- **FR-008**（治理接续）：**当** 基座就位且治理联动完成后，**系统应**使 run_all 四引擎全绿且 CI frontend job 三步全绿
- **FR-009**（业务落位预留）：**当** 裁剪完成时，**系统应**存在 src/views/nutrition/ 目录骨架与落位说明（004+ 前置）
- **FR-010**（溯源登记）：**系统应**在 web/UPSTREAM.md 登记基座来源（yudao-ui-admin-vue3 仓/commit bb3c258/引入日期/裁剪范围）
- **FR-011**（a11y 继承）：**系统应**保持菜单项键盘可达（EP Menu 原生语义——PR #125 salvage 设计意图）

## 成功标准

- **SC-001**：基座就位后 `cd web && corepack pnpm install && corepack pnpm dev && corepack pnpm build` 三命令全绿（一次性验证 ≤30 分钟）
- **SC-002**：裁剪后 src/ 总文件数 ≤1,200（基线 3,806 → 裁 18 模块+依赖清理后的量级锚）
- **SC-003**：登录后 console 零"未找到视图组件"报错（基线 194 条 → 0）
- **SC-004**：run_all 四引擎+CI frontend job 全绿
- **SC-005**：keep-alive 表单保活断言通过（填标记→切标签→切回→内容保留）

## 假设

- 假设：server（48080）与 MySQL/Redis 容器可按 CODEBUDDY §3 命令随时起活（PoC 同环境）
- 假设：D:\poc\yudao-vue3（HEAD bb3c258）为 vendor 快照源；后续上游同步走 advisory watch 循环不属本 spec
- 假设：002 设计系统 token 值平移（EP 变量族）属治理联动任务内的一环，视觉走查以"基座默认+token 平移后目测无异常"为口径（002 的 28 组合矩阵不复用——其验收对象已随 React 代码弃用）
- 假设：OpenAPI 类型管线（gen:api）保留双轨（基座手写 VO 惯例+生成类型并存）——plan 相位落接线细节

## 非目标

- 不做营养业务页面实现（FR-01/02 域功能——004+ spec，字段建模挂 [fact:data-source] 闸门）
- 不做小程序/桌面端适配（切片 3；Electron 渲染层 Vue 论证重开留彼时）
- 不做上游月度同步流程建设（advisory watch 既有长期循环）
- 不做 002 设计系统的完整重建（token 值平移+DESIGN.md 机制段改写为治理联动任务，走查口径降为目测级——完整设计系统重验属 004+ 新页面批次）
- 不做 DESIGN.md 之外的品牌定制（主色沿基座默认，调色候选 A1-A3 决策已随 002 归档转化为"用户自选"通道）

## 开放问题

- ~~[NEEDS CLARIFICATION]：.env 默认配置保留范围~~ → **已闭合（2026-12-25 用户拍板）**：`VITE_BASE_URL=http://127.0.0.1:48080` 作 `.env.example` 入库默认值（非机密，与 CODEBUDDY §3 后端口径一致）；AES 密钥/默认租户配置占位符化（FR-007 红线口径不变）
- [NEEDS CLARIFICATION]：菜单数据清理方案（SQL 清 system_menu 被裁模块行 vs 前端路由注册容错过滤——plan 相位定，影响 FR-004 验收路径）
