# Plan: 004-prod-hygiene（生产化清理与营养导航骨架）

<!-- last_reviewed: 2026-12-29（T2 执行会话对照核对：方案 B1/B2 范围与实锚一致；demo03 段 8 行菜单（536/549-555）为 tasks 起草遗漏，实施按 spec FR-004 全集执行并登记 tasks 偏差清单；上游预存 64 条悬空 role_menu 移交 T6/T7 裁量） -->

**Status**: Approved（2026-12-28 用户评审门通过——严格审视后无问题放行：本地 DB 实锚修正[menu id 30000 段/yudao_ 表名/demo 全范围]+三轮外部调研[官方清理规范+社区裁剪实践+安全 CVE]+三组拍板[八模块全量/删页保通道/codegen 保留登记]全部消化）
**Created**: 2026-12-28
**Input**: specs/004-prod-hygiene/spec.md（Approved 2026-12-28，6 用户故事/12 FR/11 Edge Cases/5 SC）+ 芋道官方《生产环境安全》《删除功能五步法》+ 社区调研（role_menu 授权链/keep-alive name/路径大小写/404 时序四坑）。

## 技术约束

- **技术栈**：后端芋道精简版 vendored（Spring Boot 3.5/JDK 21，5 启用模块）+ 前端 yudao-ui-admin-vue3 vendored（Vite 8/Vue 3/EP）——均 ADR 002/004 既定，本 plan 不改框架层
- **架构**：清理面横跨四层（种子 SQL/本地 DB/server 代码/web 代码）+导航骨架面走既有动态菜单管线（system_menu→get-permission-info→generateRoutes）；nutrition/ 目录扩位从 5 子目录到 8
- **数据**：无新数据模型（占位页零业务字段——data-source 红线）；演示数据删除走"行内容特征定位"（用户名/角色名清单），不依赖行号
- **合规**：破坏性 DB 操作（DROP/DELETE）逐表用户确认+temp/ 备份（宪法闸门+FR-010）；删除代码遵守 MIT 义务边界（LICENSE/版权行保留——UPSTREAM.md 合规矩阵）

## 技术方案

### 方案 A：死重清理（FR-005）

1. `git rm` 21 个《芋道入门》md（find 定位，零引用死重——grep 复核引用为零后删）
2. `git rm -r server/sql/{db2,dm,highgo,kingbase,oceanbase,opengauss,oracle,postgresql,sqlserver}` 保留 mysql（项目唯一方言；quartz.sql 为 MySQL 配套保留）
3. `banner.txt` 删除（启动控制台 yudao 横幅——Spring Boot 默认无 banner 亦可，删文件即回默认）
4. `server/README.md` 重写：项目工程说明（模块结构/构建命令/契约管线，溯源指 UPSTREAM.md）——不写营销内容

### 方案 B：demo 功能删除（FR-004，官方五步法顺序）

**范围扩展（审视+调研拍板 2026-12-28）**：除 demo01/02/03 外，同批删除——①SSE/WebSocket 演示页（菜单 25447/565+views/infra/sse+views/infra/web-socket+api/infra/sse；**通道保留**——yudao.websocket.enable 不动，WebSocketSenderApi 站内信推送依赖，用户拍板"删页保通道"）②菜单 id=83 目录死链。**codegen/表单构建保留**（用户拍板：先保留+登记 pending-rules 后期讨论删除——理由：开发期建模可能自用；风险缓释：菜单权限不授予业务角色）。

1. **菜单**：种子 SQL 删行（menu id 537-548 区段，以行内容 `infra/demo` 特征定位）+ 本地 DB DELETE（含 role_menu 悬空引用）
2. **表**：DROP 五张 `yudao_demo01_contact`/`yudao_demo02_category`/`yudao_demo03_course`/`yudao_demo03_grade`/`yudao_demo03_student`（本地库实锚：表名带 yudao_ 前缀非 infra_ 前缀，五张全在），备份先行
3. **后端**：`git rm -r` yudao-module-infra 的 demo01/02/03（controller/service/dal 三套）+ websocket demo（DemoWebSocketMessageListener/DemoSend/DemoReceive）——启动报错驱动清引用（官方五步法③）
4. **前端**：`git rm -r web/src/views/infra/demo/` + `web/src/api/infra/demo/`（API 目录同删——审视补漏）；菜单 id=83"代码生成案例"目录（component 指向已不存在的 infra/testDemo/index 死链）+25447"SSE 推送"+565"WebSocket 推送"演示菜单行同批删除
5. **契约联动**（故事 5）：`mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true` 黄金文件重生成→`gen:api`→`check:api` 绿

### 方案 C：演示数据清理（FR-001/002/003/009，双轨）

**保留白名单**（登录链路+系统骨架）：admin 用户、super_admin/common/tenant_admin 系统角色、部门 100 根（改名"山东国康"）、1 号租户、default OAuth2 客户端、通知 register 模板（注册流程引用——Edge Case）。

**删除清单**（种子 SQL+本地 DB 同动作）：
- system_users：演示账号（admin107-109/阿呆/admin1/a00001/测试员/Peter 等非白名单行）+关联 user_role/post 行
- system_role：非系统角色（CRM 管理员/测试数据权限/HRM/固定资产/Jack/CMS 验收等）+关联 role_menu 行
- system_dept：101-109 演示部门树（100 根保留改名）+其他租户部门
- system_tenant：121/122/165/166 演示租户（1 号保留）
- system_notify_message：全量演示消息；notify_template 的 test 模板（register 保留）
- infra_config：test2/eam 编号规则 ~20 行（id 2 init-password/register-enabled 12/13 属生产基线登记对象不删）
- system_sms_channel：演示渠道行保留+禁用（验签待办语境——FR-003 口径）

**删除顺序**（官方/社区成熟口径——先断令牌、先删关联表后主表，防孤儿行）：①oauth2 token（断演示账号登录态）→②user_role/user_post→③system_users→④role_menu→⑤system_role→⑥system_dept（叶子到根）→⑦tenant 侧（演示租户+关联）→⑧通知/配置/字典。每步 COUNT(*) 前后落盘核对。
- **字典清理（本轮调研新发现漏网项）**：system_dict_type 477 行中被裁模块前缀（MES/IoT/IM/HRM/FMS/CMS/AI/BPM/CRM/ERP/EAM/OA/PMS/WMS 等共 406 行/85%——grep 实数，aj 前缀 0 行不列）+对应 system_dict_data——官方《迁移模块》SQL 口径按前缀批量删；**保留 system_*/infra_* 前缀**（~30 行，枚举文案/操作类型/错误码展示依赖）

**执行形态**：清理 SQL 脚本落 `web/sql/`（与 menu-cleanup/brand-cleanup 同款先例，含备份表→事务→post-check+每步 COUNT 落盘）；种子 SQL 同步删行（防重建复活——SC-003 断言）；**幂等写法**（INSERT 清单行用 NOT EXISTS/DELETE 按 id 集合——社区二开成熟范式）。

### 方案 D：生产配置基线登记（FR-008）

pending-rules 新增一条（挂"上线部署前"触发位，与验证码/防暴力破解同组）：六项清单（mock-enable=false/验证码 9999 范围化/init-password 强密码/register-enabled 处置拍板/admin 密码轮转/Swagger-Druid-Actuator 关闭）——引用芋道官方《生产环境安全》为依据源。本地 application-local.yaml 零改动。

### 方案 E：首页净化（FR-006）

重写 `web/src/views/home/index.vue`（空态三段式规范——Ant Design 空状态+el-empty 官方 API 口径）：ElCard 欢迎区（系统名+用户名+日期问候）+`el-empty`（description="营养业务模块建设中"，default 插槽=该空间是做什么的一句话说明+单个主按钮"查看营养模块"路由到首个模块+低权重 link 次入口）；**禁用报错色**（建设中属正常状态非错误——Ant 规范明确）；删除全部演示数据函数/图表/外链。占位页同款三段式（description=状态+插槽=模块能力域说明+单主按钮返回首页）。**纪律**：UI 任务先读 DESIGN.md（002 FR-023 文件层防线）；色值走 EP 主色 var（色值执法双轨豁免面不变）；i18n 文案进 locales（基座 i18n 体系）。组件 name 维持 `Index`（路由 name 稳定——调研坑②）。

### 方案 F：营养导航骨架（FR-011/012）

1. **目录扩位**：nutrition/ 五子目录扩八（profile/tags/measurement/survey/food-composition + analysis/meal-plan/report）
2. **占位页组件**：`web/src/views/nutrition/<module>/index.vue` 统一模板——模块名+能力域说明+空态卡（EP Empty 组件）；成分库/分析/配餐/报告页含红线提示文案；组件 name 与菜单 component_name 一致（keep-alive 匹配）
3. **菜单 SQL**：`web/sql/nutrition-menu.sql`——system_menu 插行（1 目录"营养业务"+8 菜单行，menu id 取高段避让——以现存最大 id 实锚+预留段）+role_menu 授权行（普通角色可见性——调研坑①）+租户套餐 menu_ids 核对
4. **落位规则**：component 路径与视图路径逐字一致（T006 README 纪律——大小写敏感坑③走 CI 断言）
5. **README 更新**：nutrition/README 落位表扩八模块+各模块 PRD 能力域锚

### 方案 G：走查与收敛

- 走查通道：playwright-core+系统 Chrome 库级脚本（pitfalls 实录通道，agent-browser daemon 不稳定）；**console 零错误全局守门**（Checkly 成熟范式 auto fixture 的库级等价物）：脚本启动即挂 pageerror+console.error 收集器，末尾统一断言数组为空——非逐用例手写
- 断言集（SC-002）：登录→首屏零芋道词→用户/角色/租户/站内信零演示→demo 菜单不存在→演示账号登录失败→八模块菜单渲染+占位页可达+登录直跳路由（404 时序）
- 治理联动：CHANGELOG+UPSTREAM.md 保留清单更新+HANDOFF+render_facts+归档

## 数据模型

无新模型。删除面：2 张 demo 表 DROP+6 张系统表演示行 DELETE（方案 C 清单）；新增面：system_menu 9 行+role_menu 授权行（方案 F）。

## 契约变更

openapi.json 黄金文件重生成（demo 接口段消失）+前端 gen:api 类型同步收敛（方案 B⑤）。无三端新契约（web 单端动作）。

## 风险与权衡

- **删除量级大**（demo 三套+种子演示行+方言 SQL）：风险=漏删引用致编译红——缓解=官方五步法"启动报错驱动"顺序+每步 verify；回滚=git 历史可逆
- **menu id 冲突**：新增营养菜单 id 若撞芋道保留段会覆盖语义——缓解=**30000 段起步**（本地实锚修正：MAX(id)=25448——SSE 演示菜单 25447/25448 已占 25400+ 段，20000 段撞车；官方菜单占 1-9999 段，社区二开惯例高段避让——营养业务 1 目录取 30000、八模块取 30500/31000/31500/32000/32500/33000/33500/34000 各留 500 预留间隔，插入前 MAX(id) 实锚复核）
- **role_menu 授权遗漏**（调研坑①）：非 super_admin 角色看不到新菜单——缓解=SQL 内置授权行+走查用非超管角色抽查（可行时）
- **被否方案**：①包名/模块名 yudao 化改名（保 advisory watch 参照性+ADR 004 最小 diff——成本远超收益）；②多租户功能删除（B 端 SaaS 架构根基，官方示例的反向决策）；③首页做完整营养工作台（依赖业务设计，本 spec 只做净化过渡态——spec 非目标已锚）
