# Feature Specification: 004-prod-hygiene（生产化清理与营养导航骨架）

<!-- last_reviewed: 2026-12-30 -->

**Status**: Approved（2026-12-28 用户评审门通过——五轮讨论收敛：起 spec 彻底清理/清理占 004/首页纳入/八模块全量 PRD 对齐/目录现在定内部留业务 spec+调研四坑补入后拍板）
**Created**: 2026-12-28
**Feature Branch**: agent/004-prod-hygiene
**Input**: 用户打开系统看到大量芋道演示内容（首页/用户/角色/租户/站内信/demo 页），要求"充分完整分析现有系统中还有哪些是芋道的部分"后彻底清理；全仓盘点+芋道官方《生产环境安全》对照完成；讨论中用户追加：清空后建立营养域模块的导航占位（菜单+占位页），业务功能后续逐模块填充。用户拍板：起 spec 彻底清理/清理占 004/首页净化纳入/导航骨架同 spec 承载（不拆两个 spec）。

## 用户故事与测试

### 用户故事 1 - 演示数据清零（Priority: P1）

As a 系统使用者，I want 管理界面中不再出现任何芋道演示数据（用户/角色/部门/租户/站内信/配置），so that 系统呈现为我们的营养分析系统而非芋道演示站。

**Why this priority**：演示数据是用户直接可见的"这不是我们的系统"信号；且演示账号（admin107-109 等，密码哈希公开可登录）构成安全缺口——没有这项，其余清理无意义。

**Independent Test**：清理后登录 admin，逐页走查用户/角色/部门/租户/站内信/配置管理页，零演示条目；演示账号登录失败断言通过。

**Acceptance Scenarios**:
1. **Given** 清理后的系统，**When** 以 admin 登录查看用户管理，**Then** 用户列表仅 admin（及必要系统账号），无芋艿/阿呆/测试员等演示账号
2. **Given** 清理后的系统，**When** 以任一演示账号（如 admin107）登录，**Then** 登录失败（账号不存在或禁用）
3. **Given** 清理后的系统，**When** 全新环境重建（清库导入种子 SQL），**Then** 演示数据不复活（种子 SQL 同步改写的核心断言——芋道官方文档"避免下次初始化又长回来"）

### 用户故事 2 - demo 功能与死重代码删除（Priority: P1）

As a 开发者，I want 删除 demo01/02/03 演示功能（前端页面+后端代码+DB 表+菜单）与零引用死重（芋道教程 md/非 MySQL 方言 SQL/营销 README/banner），so that 仓库只含本项目需要的代码资产。

**Why this priority**：demo 功能是"代码生成示例"非业务功能（用户可见且易混淆）；死重是仓库体积与认知负担。与故事 1 同级——同为"彻底清理"的用户核心诉求。

**Independent Test**：`mvn compile` 绿+前端三绿+登录走查 console 零"未找到视图组件"；占位组件 name 与菜单 component_name 一致（keep-alive include 匹配依赖，社区实证坑），后续真页面替换占位页时路由 name 保持稳定（缓存/权限/导航代码依赖）+品牌词 grep 断言（死重文件归零）。

**Acceptance Scenarios**:
1. **Given** demo 功能删除后的系统，**When** admin 登录查看菜单，**Then** 无"开发示例"目录（demo01/02 菜单及其按钮权限消失，role_menu 悬空引用已清）
2. **Given** 死重删除后的仓库，**When** 全仓搜索《芋道入门》md 与非 MySQL 方言 SQL 目录，**Then** 零命中
3. **Given** demo Controller 删除后的契约，**When** 跑 OpenApiSpecTest 重生成黄金文件，**Then** demo 接口从 openapi.json 消失且 CI 断言绿

### 用户故事 3 - 首页净化（Priority: P2）

As a 系统使用者，I want 登录后首页显示我们的系统名与欢迎语（非芋道项目卡片/营销通知/假图表/外链），so that 首屏即确立产品身份。

**Why this priority**：首页是打开系统的第一眼，但净化页是过渡态（正式营养工作台挂后续业务 spec）——低于数据/代码清理。

**Independent Test**：登录后首屏走查：页面标题/文案为营养系统口径，零 yudao/芋道/iocoder/yudaocode 词；typecheck/lint/build 三绿。

**Acceptance Scenarios**:
1. **Given** 净化后的首页，**When** admin 登录进入 /index，**Then** 页面显示"膳食营养分析系统"欢迎语+用户名+空态引导，无项目卡片/通知公告/统计图表区块
2. **Given** 净化后的首页源码，**When** grep yudao|芋艿|iocoder|yudaocode，**Then** 零命中

### 用户故事 4 - 生产配置基线登记（Priority: P2）

As a 运维准备者，I want 芋道官方《生产环境安全》清单中的未登记项（mock-enable/验证码成对开启/init-password/register-enabled/admin 轮转/Swagger-Druid-Actuator 关闭/yudao.demo 键/短信验证码 9999/网络边界）全部登记为治理待办挂"上线部署前"触发位，so that 上线时有一份可执行检查清单，且开发态走查链不受影响。

**Why this priority**：这些项只在上线时才触发风险（本地开发态开着是合理的）；登记的价值=防上线遗忘，属"立即低成本、长期高价值"项。

**Independent Test**：pending-rules 存在生产基线条目（含九项+触发条件"上线部署前"）；本地 `application-local.yaml` 零改动（走查链依赖）。

**Acceptance Scenarios**:
1. **Given** 登记完成，**When** 查看 memory/pending-rules.md，**Then** 存在生产配置基线条目覆盖九项：mock-enable=false/验证码成对开启（后端 enable+前端 VITE_APP_CAPTCHA_ENABLE，基座 Verify 滑块链路）/init-password 强密码/register-enabled 处置（本地+种子已关闭，生产保持 false）/admin 密码轮转/管理端面关闭（Swagger-Druid-Actuator）/yudao.demo 键确认 false/短信验证码 begin-code/end-code 覆盖默认 9999/网络边界（Nginx 404 拦截+端口收口，部署时执行官方文档 §5/§6）
2. **Given** 登记完成，**When** 本地跑起服链（compose+spring-boot:run local），**Then** 一切如常（local 配置零改动）

### 用户故事 5 - 契约与类型同步（Priority: P1）

As a 前端开发者，I want demo 接口从 OpenAPI 契约与生成类型中消失，so that 前端类型层不残留死接口。

**Why this priority**：契约是三端唯一事实源（api-contracts 规则）；后端删 demo Controller 而契约不动=漂移，CI check:api 断言必红。

**Independent Test**：`mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true` 黄金文件更新（demo 路径消失）→ `corepack pnpm gen:api` 类型再生成 → `check:api` 绿。

**Acceptance Scenarios**:
1. **Given** demo Controller 已删，**When** 重生成 openapi.json，**Then** /admin-api/infra/demo01-contact 等路径零出现
2. **Given** 黄金文件已更新，**When** 跑 `check:api`，**Then** 生成类型与黄金文件逐字节一致（demo 类型收敛）

### 用户故事 6 - 营养域导航骨架（八模块全量建位，Priority: P1）

As a 系统使用者，I want 清理后的侧栏导航出现"营养业务"模块分组（档案管理/标签管理/基础测量/膳食调查/营养分析/配餐管理/报告中心/成分库八个模块菜单+占位页面——按 PRD 能力域 1-6 全量对齐），so that 系统的导航结构完整呈现我们的产品域而非只剩芋道的系统管理工具集。

**Why this priority**：清理只做减法——清完后侧栏仅剩"系统管理/基础设施"两组合芋道工具，产品无脸面；导航骨架是加法侧的最小产品形态，让 004 交付"清理后的系统有我们的骨架"，与数据清理同级（用户讨论中追加的核心诉求）。**模块清单拍板（2026-12-28）**：按 PRD 能力域 1-6 全量建位八模块；目录粒度现在定，模块内部页面结构与模块间数据流留各业务 spec specify 相位（用户两拍板）。

**Independent Test**：admin 登录后侧栏出现"营养业务"分组与八模块菜单；逐模块点击进入占位页（统一空态模板，无 console 报错）；登录后直跳任一营养模块路由（404 时序防回归）；菜单数据走 system_menu SQL 脚本化插行+role_menu 授权行（T006 README 落位规则；nutrition/ 子目录同步扩位）。

**Acceptance Scenarios**:
1. **Given** 导航骨架建立后，**When** admin 登录查看侧栏，**Then** 出现"营养业务"目录分组，含档案管理/标签管理/基础测量/膳食调查/营养分析/配餐管理/报告中心/成分库八项菜单（role_menu 授权已随 SQL 插入——非 super_admin 角色亦可见性待授权核对）（与 `web/src/views/nutrition/` 子目录一一对应——PRD 能力域 1 档案[含标签/测量]/2 膳食调查/3 营养分析/4 配餐/5 报告/6 成分库 全量对齐）
2. **Given** 导航骨架建立后，**When** 依次点击五个模块菜单，**Then** 每个进入统一占位页（模块名+规划中空态卡），console 零"未找到视图组件"；占位组件 name 与菜单 component_name 一致（keep-alive include 匹配依赖，社区实证坑），后续真页面替换占位页时路由 name 保持稳定（缓存/权限/导航代码依赖）
3. **Given** 成分库/营养分析/配餐管理/报告中心的占位页，**When** 查看页面内容，**Then** 占位页含红线提示（成分库=[fact:data-source] 数据源决策完成前不建模；营养分析/配餐/报告=依赖 005 口径底座的数据模型与计算口径——nutrition README 口径一致）

### Edge Cases

- 删除演示角色时若 `system_role_menu`/`system_user_role` 存在关联行：一并清理（悬空引用），芋道官方五步法第一步要求
- 删除 1 号租户下的演示部门树（100-109 等）时，admin 的 dept_id 关联需保对齐（admin 属租户 1、部门 100 为根——保留根部门并改名"山东国康"，或迁移 admin 挂靠，plan 相位定）
- 种子 SQL 改写后行号整体位移：清理脚本以"行内容特征"（演示用户名/角色名清单）定位而非行号
- `infra_demo01_contact`/`infra_demo02_category` 表在本地 DB 存在数据时：DROP 前备份（宪法 DB 闸门）
- 契约重生成时 openapi.json 中 demo 段删除导致键序变化：黄金文件整体重写（T6 键序规范化管线保证确定性）
- 首页净化后 keep-alive 表单保活断言（003 PoC/T008 断言链——POC_MARKER/T008_KEEPALIVE_MARKER，frontend-base-poc-report.md 产物）回归：净化页不含表单，断言对象改为路由跳转后返回首页组件仍挂载
- component 路径大小写：菜单 component 值与 views 实际路径逐字一致（Windows 本地不区分大小写会绿、Linux CI 构建会红——社区实证坑，走查+CI 双断言）
- 登录后直跳营养模块路由用例：动态路由注册完成前的 404 通配兜底时序（基座既有处理，断言防回归）
- `system_notify_template` 的 test/register 模板被上游代码引用（注册流程默认发欢迎通知）：删模板前核实注册流程关闭态下的引用安全
- SMS 渠道 1 号行删除 vs 禁用：按已有验签待办口径处置（渠道行存在是验签待办的前提语境）——倾向保留行+禁用，plan 相位定

## 功能需求

- **FR-001**（演示数据-用户）：**当** 演示数据清理完成后，**系统应** 使 `system_users` 仅含 admin 与必要系统账号（演示账号 admin107-109/阿呆/admin1/a00001/测试员等物理删除，种子 SQL 同步）
- **FR-002**（演示数据-角色部门租户）：**当** 演示数据清理完成后，**系统应** 使角色仅含系统角色（super_admin/common/tenant_admin）、部门树仅含根部门（本机构结构占位）、租户仅含 1 号"山东国康"，关联表（role_menu/user_role）悬空引用同步清零
- **FR-003**（演示数据-内容）：**当** 演示数据清理完成后，**系统应** 使站内信（notify_message ~90 条+test 模板）、`infra_config` 垃圾行（test2/eam 编号规则 ~20 条）清零，SMS 演示渠道行按验签待办口径处置（保留+禁用）
- **FR-004**（demo 功能删除）：**当** demo01/02/03 功能删除后，**系统应** 使前端 demo 视图、后端 demo 三套代码（controller/service/dal）、DB 演示表、菜单 537-548 及 role_menu 关联全部消失，登录走查 console 零"未找到视图组件"；占位组件 name 与菜单 component_name 一致（keep-alive include 匹配依赖，社区实证坑），后续真页面替换占位页时路由 name 保持稳定（缓存/权限/导航代码依赖）
- **FR-005**（死重清理）：**当** 死重清理完成后，**系统应** 使 21 个《芋道入门》教程 md、9 个非 MySQL 方言 SQL 目录（含配套 `sql/tools/` 转换工具，2026-12-29 实施拍板同批删除）、banner.txt 营销内容从仓库消失，`server/README.md` 重写为本项目工程说明
- **FR-006**（首页净化）：**当系统处于** 登录完成后的首屏状态期间，**系统应** 显示营养系统名+欢迎语+空态（零芋道项目卡/营销通知/假图表/github 外链）
- **FR-007**（契约同步）：**当** 后端 demo Controller 删除后，**系统应** 使 openapi.json 黄金文件与前端生成类型同步收敛（demo 接口零出现，CI check:api 断言绿）
- **FR-008**（生产基线登记）：**当** 本 spec 实施时，**系统应** 在 pending-rules 登记生产配置基线九项（mock-enable/验证码成对开启/init-password 强密码/register-enabled/admin 轮转/管理端面关闭[Swagger-Druid-Actuator]/yudao.demo 键/短信验证码 9999 覆盖/网络边界）挂"上线部署前"触发位，本地 local 配置零改动
- **FR-009**（种子同步）：**当** 任一演示数据清理动作作用于本地 DB 时，**系统应** 同步改写 `server/sql/mysql/ruoyi-vue-pro.sql` 对应行（防重建复活）
- **FR-010**（备份纪律，可并行）：**若** 涉及 DB 破坏性操作（DROP/DELETE），**系统应** 先备份受影响表至 temp/ 并经用户逐项确认（宪法 DB 闸门）
- **FR-011**（营养导航骨架）：**当** 清理完成后，**系统应** 在侧栏建立"营养业务"菜单分组（system_menu SQL 脚本化插行——component 路径与 `web/src/views/nutrition/` 五子目录视图路径逐字一致，generateRoutes 动态注册），含档案管理/标签管理/基础测量/膳食调查/营养分析/配餐管理/报告中心/成分库八模块（PRD 能力域 1-6 对齐；nutrition/ 子目录同步扩位）；role_menu 授权行同步插入（新菜单不授权=角色不可见——社区实证头号坑，super_admin 超集角色除外）、租户套餐 menu_ids 同步核对（1 号租户默认套餐口径）
- **FR-012**（占位页）：**当** 用户点击任一营养模块菜单时，**系统应** 显示统一占位页模板（模块名+能力域说明+规划中空态卡；占位页含红线提示（成分库=data-source；分析/配餐/报告=依赖 005 口径底座）），console 零"未找到视图组件"；占位组件 name 与菜单 component_name 一致（keep-alive include 匹配依赖，社区实证坑），后续真页面替换占位页时路由 name 保持稳定（缓存/权限/导航代码依赖）

## 非目标

- **多租户功能删除**：租户体系是 B 端 SaaS 架构根基（四类机构），保留——与芋道官方"删除功能"示例方向相反的明确决策
- **正式营养工作台设计**：首页净化仅为过渡态，正式工作台（统计/图表/待办）依赖营养业务 spec（005+）
- **Java 包名/模块名 yudao 化改名**：保 advisory watch 参照性与 ADR 004 vendored 最小 diff 纪律
- **生产环境实际部署**：本 spec 只登记基线，不部署
- **`application-local.yaml` 开发态开关修改**：走查链依赖（admin/admin123 登录断言/mock 调试）

## 成功标准

- **SC-001** 三端验证链全绿：`mvn compile`+OpenApiSpecTest 断言绿 / 前端 typecheck+lint+build 三绿 / `check:api` 绿
- **SC-002** 走查断言：登录 admin → 首屏零芋道词 → 用户/角色/租户/站内信页零演示数据 → demo 菜单不存在 → 演示账号登录失败 → 营养业务八模块菜单渲染+占位页可达（playwright-core 通道）
- **SC-003** 种子重建断言：演示数据不复活（种子 SQL 与本地 DB 清理动作一一对应——抽样比对演示行在种子 SQL 零命中）
- **SC-004** run_all 治理链 exit 0（含 C 系列文档联动）
- **SC-005** 品牌词 grep 断言：死重对象（教程 md/方言 SQL/营销 README/banner）归零；运行态用户可见面零芋道词（保留清单除外——UPSTREAM.md 注记锚）
