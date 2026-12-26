# Feature: 000-scaffolding（项目脚手架）

**Status**: Approved (2026-12-08 用户评审确认——严格审视修复 4 处后无遗留问题；同日 FR-004 选型落 plan 已定稿)
**Created**: 2026-12-08
**演进**: PR #15 起草 → #16 官方骨架重写+EARS → #17 选型收口 → #18 壳取舍收口 → #19 评审确认 Approved（squash 均已合入 main；plan 相位演进见 plan.md/decisions.md）
**Input**: 里程碑决策——工程骨架先行，数据源决策后移至切片 0 schema 前（2026-12-08 用户拍板）

<!-- last_reviewed: 2026-12-09（演进链补 #19 收口；FR-004 选型定稿随 plan 评审门闭合同步） -->

## 用户故事与测试

<!-- 官方骨架：P1/P2/P3 优先级排序；每条独立可测试（单独完成即构成可用切片）；GWT 验收场景。 -->

### 用户故事 1 - 双工程骨架可构建可启动（Priority: P1）

开发者 clone 仓库后，按 CODEBUDDY.md §3 的命令即可完成安装、构建并启动前后端双工程（技术栈见 ADR 002，本文不重述选型）。

**Why this priority**：没有可构建的工程骨架，一切后续开发仍停留在纸面——这是本项目从治理元工作转向业务产出的第一步，单独完成即有交付价值（本地环境可跑通）。

**Independent Test**：clone 后依次执行后端构建、前端 dev 命令，双工程均成功即为 P1 完成——不依赖契约管线、lint 或 CI。

**Acceptance Scenarios**:
1. **Given** 全新 clone 的仓库与满足假设节的本地环境（JDK 21/Node 22/Docker），**When** 按 CODEBUDDY §3 命令执行后端构建，**Then** 构建成功且 springdoc 产出 OpenAPI spec 文件
2. **Given** 同上环境，**When** 执行前端 dev 命令，**Then** 本地服务启动、页面可访问
3. **Given** `docker compose up` 已启动依赖服务，**When** 后端启动，**Then** 健康检查端点返回正常状态

### 用户故事 2 - 契约管线与 lint 闭环（Priority: P2）

开发者改后端接口后，契约同步断言与 lint 能在本地/CI 拦住"类型断裂"与代码风格违规（ADR 002 后果① 的机械防线）。

**Why this priority**：双语言栈的最大风险是类型静默漂移——P1 骨架可用后，这是第一道必须补上的防线；不依赖 CI 扩展即可在本地验证。

**Independent Test**：故意制造一处接口变更不同步类型 + 一处 lint 违规，本地契约断言与 lint 命令均红（红绿验证）即 P2 完成——CI 场景归用户故事 3 验收。

**Acceptance Scenarios**:
1. **Given** 后端接口与前端生成类型同步的基线，**When** 修改后端接口而不重新生成前端类型，**Then** 契约同步断言失败（非零退出）
2. **Given** 干净的骨架代码，**When** 引入一处 lint 违规，**Then** lint 命令非零退出；移除后通过
3. **Given** 前端类型生成流程，**When** 执行生成，**Then** 产物不出现在 git status（已 gitignore 且挂构建依赖）

### 用户故事 3 - CI 扩展与治理回填（Priority: P3）

PR 上的 CI 能构建双工程并断言契约同步；治理文档的反事实标记被真实命令解除（解锁 [fact:scaffolding-000]）。

**Why this priority**：远程红绿可见（免费档口径）与治理指令可信（无幽灵命令）是长期质量的保障，依赖 P1/P2 的命令真实存在才能回填。

**Independent Test**：推一个含契约破坏性变更的试验分支，PR CI 红；回填后 `node checks/run_all.js` 全绿且 agentsmd-lint 评分不再有 dev-env/test 豁免。

**Acceptance Scenarios**:
1. **Given** 双工程构建与契约断言已入 CI，**When** PR 引入破坏性契约变更，**Then** CI job 失败（红绿验证）
2. **Given** CODEBUDDY §3 已回填真实命令，**When** 运行 `node checks/run_all.js`，**Then** 全绿且无 dev-env/test 豁免项
3. **Given** implement 收尾，**When** 治理回填完成，**Then** `memory/open-facts.md` 的 scaffolding-000 翻 decided

### Edge Cases

- JDK/Node/pnpm 版本低于假设节要求时，构建/安装应在早期给出可读错误（不静默产出错产物）
- 后端默认端口被占用时，应可通过配置覆盖启动（不硬编码端口）
- compose 数据库连接失败时，后端启动应给出明确诊断（不长时间挂起）
- 冷启动拉取依赖（Maven/npmmirror）超时时，错误信息应指明网络前置（境内网络假设）

## 功能需求

<!-- EARS 中文句式（六句型速查见 _templates/spec.md）；技术选型引用 ADR 002，本文只写验收行为。 -->

- **FR-001**（后端工程骨架）：**当**开发者执行后端构建命令时，**系统应**完成编译并产出可被 FR-003 管线消费的 OpenAPI spec 文件（构建期落盘，不依赖服务启动）
- **FR-002**（前端工程骨架）：
  - **当**开发者执行前端 dev 命令时，**系统应**启动本地开发服务且页面可访问
  - **当**开发者执行 build 或 typecheck 命令时，**系统应**零错误完成
- **FR-003**（契约管线）：
  - **若**后端接口变更后未重新生成前端类型，**系统应**在契约同步断言中失败（非零退出）
  - **系统应**将类型生成产物排除出版本控制（gitignore）并纳入构建依赖
  - 三坑预防（date-time 统一 string / springdoc 强制 required / 禁改名注解）按 ADR 002 决策 6 落地为断言
- **FR-004**（lint 入口）：
  - **当**代码含风格或格式违规时，**系统应**以非零退出报告具体违规位置
  - **当**在干净骨架上执行 lint 命令时，**系统应**通过
  - 选型落 plan 相位已定（2026-12-08 拍板）：后端 Spotless（格式化+检查）+ Checkstyle（P3C 规则集精简版——规则集以 ContiNew Admin ocn-checkstyle.xml 为基础裁剪，其声明遵循 P3C 黄山版）；前端 ESLint flat + Prettier。SpotBugs 缺陷检查为切片 1 前置任务（业务代码出现时引入），SonarQube 不引入
- **FR-005**（本地环境）：**当** `docker compose up` 启动依赖服务且后端启动后，**系统应**通过健康检查端点返回正常
- **FR-006**（治理回填）：**当** implement 收尾时，**系统应**完成 CODEBUDDY §3 真实命令回填、agentsmd-lint dev-env/test 豁免解除、端级规则正文填充（frontend-web 必做；desktop/mobile 壳不进 000、随切片 3 竖切落地，其规则填充同步改挂切片 3 触发——取舍依据见 memory/decisions.md 2026-12-08 壳取舍拍板行）
- **FR-007**（CI 扩展）：**若** PR 引入破坏性契约变更或构建失败，**系统应**在 CI job 中以红状态呈现（免费档口径：远程红绿可见，强制靠本地门禁）
- **FR-008**（同步引擎占位）：**系统应**为同步引擎保留接口占位（不实装，实装在切片 3）——细节推迟已由 ADR 002 待办行补注收口（2026-12-08 拍板）

## 成功标准

- **SC-001**：全新 clone 后，按 CODEBUDDY §3 命令全链可跑：安装依赖 → 构建成功 → 双工程启动 → lint 通过 → 契约断言通过
- **SC-002**：FR-003 的破坏性变更场景（改接口不同步类型）在本地命令与 PR CI 上均红
- **SC-003**：回填后 `node checks/run_all.js` 全绿且 agentsmd-lint 评分不再含 dev-env/test 两项 error（豁免解除）
- **SC-004**：仓库 git status 在类型生成产物存在时保持干净（产物零入库）

## 假设

- 本地环境：JDK 21、Node 22、pnpm 已安装且版本满足（版本以 ADR 002/芋道官方要求为准）；Docker Desktop 可用（MySQL+Redis 容器）
- 网络：境内网络环境，依赖源经 Maven 中央仓/npmmirror（镜像配置属 plan/tasks 细节）
- 技术栈与工程结构（双工程、OpenAPI 串联）均遵循 ADR 002，本文不重复选型理由
- 开发期占位数据 USDA CC0 已拍板（2026-12-08），本相位不涉及数据接入

## 非目标

- 任何业务功能与数据模型——含营养数据源、成分库 schema（切片 0；本相位禁止建模，防占位数据结构先入为主导致换源返工）
- Electron 壳与小程序壳（不进 000，随切片 3 三端落地竖切到达——2026-12-08 拍板；desktop/mobile 端级规则填充同步挂切片 3）
- 同步引擎实装（切片 3；FR-008 仅留占位）
- 芋道管理屏（租户/角色/菜单）React 重建（切片 2，ADR 002 后果④）
- 生产部署与境内云（compose 仅为本地开发环境）
- 首个业务 API 契约（属切片 0 三端契约骨架，本相位只通管线）
- 芋道引入形态选型（整仓 vendor vs 模块裁剪）——属 plan 相位技术决策（spec 只写验收行为，选型 HOW 归 plan/ADR；PR #15 草稿曾列为开放问题 Q2，重写时按 WHAT/HOW 分界归位）
