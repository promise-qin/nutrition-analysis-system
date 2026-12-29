# Tasks: 004-prod-hygiene（生产化清理与营养导航骨架）

<!-- last_reviewed: 2026-12-29 -->

**Status**: Approved（2026-12-28 用户条件评审门——"完整检查审视后无问题通过"：主线程终审自查发现 4 处 verify/范围缺陷[T1 grep 模式与真实文件名《芋道 Spring Boot XXX 入门》不匹配/T4 误伤生成类型目录/T5 漏 SseDemoSend 契约断言/T2 漏 25448 按钮行]，修复后通过）
**Input**: specs/004-prod-hygiene/spec.md（Approved 2026-12-28，6 故事/12 FR/11 Edge Cases/5 SC）+ plan.md（Approved 2026-12-28，A-G 七方案）+ 四路网络调研（芋道官方五步法三源交叉/Spec Kit 社区 oracle 规范/OpenAPI 契约同步业界实践/MySQL 幂等模式——结论：plan 与成熟方案一致无原则性偏差）+ Explore 实证核查 10 疑点（SseController 引用/套餐 111/基线 DB 行/003 断言链归属等）。

> 前提：plan.md 已过评审门（Approved 2026-12-28）。每任务一条，小到单个会话内可实现并验证。
> **环境前置**：走查类任务（T7/T10/T11）前置——`docker compose up -d` 双 healthy（13306/13379）+ 后端 48080（`cd server/yudao-server && mvn spring-boot:run -Dspring-boot.run.profiles=local`）+ 前端 80（`cd web && corepack pnpm dev`）。
> **宪法闸门**：T2/T7 含破坏性 DB 操作（DELETE/DROP），实施时逐表/逐项用户确认+temp/ 备份（FR-010，Must Never 2）。
> verify 尾注为 oracle 类型标注（命令/DB truth/走查/grep——Spec Kit 社区规范）。

## 任务清单

- [x] T1  **死重清理**（方案 A，validates FR-005）[P]：`git rm` 21 个《芋道 Spring Boot XXX 入门》教程 md（server 树内，实数=25 md−README×3−UPSTREAM——T 实施时重锚；**实测重锚=21，find 实数**）+9 个非 MySQL 方言 SQL 目录（server/sql/{db2,dm,highgo,kingbase,oceanbase,opengauss,oracle,postgresql,sqlserver}，mysql+quartz.sql 保留）+banner.txt 删除+`server/README.md` 重写为项目工程说明（模块结构/构建命令/契约管线，溯源指 server/UPSTREAM.md）→ verify: `cd server && mvn compile` 绿 + `find server -name "《芋道*.md" -not -path "*/node_modules/*" | wc -l` 得 0 + 方言目录 `ls server/sql/` 仅剩 mysql 与 tools（命令+grep）
  **实施扩展拍板（2026-12-29，T1 执行会话用户确认+外部规范调研依据）**：①`sql/tools/` 同批整删（功能与方言目录耦合：convertor.py 转换器+7 方言子目录+非 MySQL 测试库 compose——Google Sensenmann/腾讯治理实践/GitLab/Meta SCARF 四家证据同向；verify 措辞修正"仅剩 mysql 与 tools"→"仅剩 mysql"）②banner 包整体删除（BannerApplicationRunner 每次启动打印 iocoder 文档链接+20 行模块广告——含 AutoConfiguration.imports:6 注册行，编译+上下文启动双验证）③application.yaml `yudao.web.admin-ui.url` 死配置行删除（grep 实证零消费者）。三者偏差同步登记收敛表 FR-005 行（非静默扩项）
- [x] T2  **demo 删除①②DB 面**（方案 B1/B2，validates FR-004 前半+FR-009）[P]：种子 SQL+本地 DB 双轨删除 demo 菜单段（537-548+25447/**25448 按钮**+565+id=83 死链目录——行内容特征定位）+ role_menu 关联行 + 五张 yudao_demo 表 DROP（备份先行 temp/）+ **租户套餐 111 menu_ids 数组清 demo 段 id**（复审发现，否则删除侧悬空引用）+ 565 种子旧值随删行消解；**破坏性逐表用户确认** → verify: DELETE/DROP 后 COUNT 落盘核对（DB truth：菜单段零行+role_menu 悬空零+五表不存在+套餐 111 数组无 demo id）+ 种子 SQL 抽样 grep 断言（grep）
  **实施扩展拍板（2026-12-29，T2 执行会话用户确认）**：①**demo03 段 8 行菜单补入全集**（536 主子表内嵌/549-554 主子表标准+学生 CRUD 五按钮/555 主子表 ERP——spec FR-004 明文含 demo03，tasks 起草时 id 枚举遗漏，种子亲验发现；本地 DB 实存 16/24 行，536/549-554 八行本库无此导入早于上游增量，种子侧仍删防重建复活）②**role_menu 实数 253 条**（种子 45+本地运行态累积：演示角色 246-261 十六个角色×14——按 menu_id IN 全集维度删除覆盖）③种子重建独立验证库全量导入跑七项断言（**新增强验证**：SC-003 前置实证——menu/role_menu/五表/demo 残留全零+套餐 235 元素零残留；发现上游种子预存 64 条悬空 role_menu（id 1679-1858/12570 段，原文即有非本次引入——登记 T6/T7 裁量）④编辑缺陷自纠一次：demo 区段在文件末尾吞掉收尾 `SET FOREIGN_KEY_CHECKS=1`——对照原文补回+BEGIN/COMMIT 43:43 平衡断言。偏差同步登记收敛表 FR-004/FR-009 行（非静默扩项）
- [x] T3  **demo 删除③后端代码**（方案 B3+复审核实，validates FR-004）blocked by: T2：`git rm -r` yudao-module-infra 下 controller/admin/demo+service/demo+dal/demo 三套 + websocket demo（DemoWebSocketMessageListener/DemoSendMessage/DemoReceiveMessage）+ **SseController.java:11,81 DemoReceiveMessage 引用同批处理**（复审发现唯一编译红风险点——删 sendDemoMessage 接口或换类型）→ verify: `cd server && mvn compile` 绿 + `grep -r "Demo01Contact\|Demo02Category\|Demo03\|DemoWebSocketMessageListener\|DemoReceiveMessage\|DemoSendMessage" server/yudao-module-infra/src/ --include="*.java" -l` 零命中（命令+grep——官方"编译≠隔离消失"）
  **实施完成（2026-12-29，PR 内）**：53 文件 -3174 行（三套 47+websocket 3+SseDemoSendReqVO 1+SseController/ErrorCodeConstants 两编辑——复审 P2 勘正：原登记"三套 48"失实，`git ls-tree` 实数 47；加总算式 47+3+1+2=53 自洽）；**范围补入（审视轮，偏差登记）**：ErrorCodeConstants 11 个 demo 错误码常量（DEMO01_/02_/03_ 段）——官方五步法第三步明文项，tasks 起草遗漏；SseController 按计划拍板"裁剪+登记三件套"（删 send-demo 端点留 get-config 通道——push-form.vue 消费，拆壳保芯）；唯一监听器删除后框架集合注入空 List 已证伪安全；verify 三绿全落（compile+lint+grep 零命中，grep 断言扩展 DEMO01_/DEMO02_/DEMO03_ 前缀）
- [x] T4  **demo 删除④前端代码**（方案 B4，validates FR-004）blocked by: T2：`git rm -r` web/src/views/infra/demo/+web/src/api/infra/demo/+web/src/views/infra/sse/+web/src/views/infra/web-socket/+web/src/api/infra/sse/（SSE/WebSocket 演示页同批——通道保留，yudao.websocket.enable 不动）→ verify: `cd web && corepack pnpm typecheck && corepack pnpm lint && corepack pnpm build` 三绿 + `grep -r "demo01\|demo02\|demo03" web/src/ -l --exclude-dir=types` 零命中（生成类型目录归 T5 范围不在此断言）（命令+grep）
  **实施完成（2026-12-29，PR 内）**：9 文件 -1661 行；**范围偏差（登记）**：`api/infra/sse/` 裁剪不整删——删 sendSseDemo/SseDemoSendReqVO 演示 API，保留 getSseConfig/closeSseConnection 通道 API（push-form.vue 系统通知真实业务页消费 getSseConfig，任务原文"整删"会编译红——计划期实锚发现，与"删页保通道"拍板同向）；verify 四绿全落（三绿+grep 零命中）
- [x] T5  **demo 删除⑤契约同步**（方案 B5，validates FR-007，故事 5）blocked by: T3：OpenApiSpecTest 重生成黄金文件→前端类型再生成→断言 → verify: `cd server && mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true -Dsurefire.failIfNoSpecifiedTests=false` + `cd web && corepack pnpm gen:api && corepack pnpm check:api` 全绿 + `grep -c "demo01-contact\|demo02-category\|demo03-student\|SseDemoSend" server/docs/openapi.json web/src/api/types/index.ts` 双零（命令——业界契约同步标准动作）
  **实施完成（2026-12-29，PR 内）**：51 条 demo 路径消失（demo01 7+demo02 6 含 /list+demo03 37+sse/send-demo 1——复审 P2 勘正：原登记"52"及分项"demo02 5/demo03 39"均失实，JSON 逐段计数实数 51/6/37）；`infra/sse/get-config` 双侧保留断言（通道行为未变证明）；gen:api+check:api+typecheck 复跑全绿；**契约测试兼载 T3 运行时验收实证**（Spring 完整上下文启动成功——空 listeners List 装配+@Autowired(required=false) 注入无恙）；**实施插曲（pitfalls 候选登记）**：首轮红 NoClassDefFoundError——target 残留 6 个陈旧 demo 字节码（增量编译不清理孤儿 .class），find 清理后复跑绿（3/3）
- [ ] T6  **演示数据清理脚本编写**（方案 C 前半，validates FR-009）[P]：web/sql/prod-data-cleanup.sql——先例同款四件套（备份表→事务→post-check COUNT）+幂等写法（DELETE 按 id 集合）；白名单（admin/系统角色/部门 100 根改名/1 号租户/default OAuth2 客户端/register 通知模板）+删除清单（用户/角色/部门/租户/站内信/配置/SMS 渠道保留禁用）+字典 406 行前缀批量删（实数清单）+种子 SQL 同步改写（行内容特征定位）→ verify: 脚本本地 DB 执行（独立测试库先演练）+post-check COUNT 人工核对落盘（DB truth——web/sql 先例 post-check 为注释态人工核对，无 dry-run 机制）+种子抽样 grep 断言（grep）
- [ ] T7  **演示数据执行**（方案 C 后半+复审并入，validates FR-001/002/003）blocked by: T6：八步顺序执行（①oauth2 token 断登录态→②user_role/user_post→③system_users→④role_menu→⑤system_role→⑥system_dept 叶到根→⑦tenant 侧含**套餐 113 悬空（brand-cleanup 残留）+114 Peter 翻译验收包**（复审并入）→⑧通知/配置/字典）每步 COUNT 前后落盘；**破坏性逐项用户确认** → verify: 走查演示账号（admin107 等）登录失败+用户/角色/部门/租户/站内信页零演示条目+种子重建抽样零命中 SC-003（走查+DB truth）
- [ ] T8  **生产基线登记**（方案 D+复审核实，validates FR-008）[P]：memory/pending-rules.md 新增一条挂"上线部署前"触发位，六项清单——①mock-enable=false（yaml 项，application-local.yaml:262 现 true）②验证码范围化（captcha enable 现 false）③init-password 强密码（**DB infra_config id=2 行，现 '123456'**）④register-enabled 处置（**DB infra_config id=13 行，现 'true'**）⑤admin 密码轮转⑥Swagger-Druid-Actuator 关闭——引用芋道官方《生产环境安全》为依据源；本地 application-local.yaml 零改动 → verify: `node checks/run_all.js` exit 0（命令）
- [ ] T9  **首页净化**（方案 E+复审核实，validates FR-006）[P]：重写 web/src/views/home/index.vue——空态三段式（ElCard 欢迎区+el-empty+单主按钮"查看营养模块"路由跳转+低权重 link 次入口）+删全部演示数据函数/图表/外链；**先读 DESIGN.md**（002 FR-023 防线）；色值走 EP 主色 var；i18n 文案进 locales；**组件 name 维持 `Index`**（keep-alive 匹配——003 PoC/T008 断言链回归）→ verify: 前端三绿+首屏零芋道词走查（yudao/芋艿/iocoder/yudaocode）+路由跳转后返回首页组件仍挂载（走查——003 POC_MARKER 协议形态）
- [ ] T10 **营养导航骨架**（方案 F+复审核实，validates FR-011/012）blocked by: T2, T7：nutrition/ 五子目录扩八（profile/tags/measurement/survey/food-composition+analysis/meal-plan/report）+八占位页统一模板（组件 name 与菜单 component_name 一致——keep-alive）+web/sql/nutrition-menu.sql（menu id 30000 段避让+role_menu 授权行 INSERT...NOT EXISTS 幂等+租户套餐 menu_ids 核对）+nutrition/README 落位表扩八模块 → verify: 前端三绿+走查 admin 登录侧栏"营养业务"八模块渲染+逐模块占位页可达 console 零错+**租户 1 common 角色（user 2/role 2 种子实锚）可见性抽查**（不走种子租户管理员通道——tenant_isolation.js:33 实锚密码未知）+登录直跳营养路由 404 时序防回归（走查）
- [ ] T11 **走查与收敛**（方案 G，validates SC-001~005 全量）blocked by: T1-T10：playwright-core+系统 Chrome 库级走查脚本（console 零错误全局守门——pageerror+console.error 收集器模式）跑 SC-002 断言集全链+CHANGELOG+UPSTREAM.md 保留清单更新+HANDOFF+render_facts+收敛表逐 FR 对照（FR-001~FR-012 遗漏/偏差如实列出，**不允许静默缺漏**）→ verify: 走查脚本 exit 0+`node checks/run_all.js` exit 0+收敛表零静默缺漏（命令+走查）
- [ ] T12 **归档与治理联动**（SDD §5，validates 全功能收口）blocked by: T11：git mv specs/004-prod-hygiene→docs/archive/specs/+specs/README 状态段+README.md/CODEBUDDY.md 目录地图同步+pending-rules 主线索引条更新（005 营养口径底座启动语境）——归档即本 PR 同 003 T009 先例 → verify: `ls docs/archive/specs/` 含 004-prod-hygiene+`node checks/run_all.js` exit 0（命令+DB truth）

## 收敛检查（implement 末尾必做）

| FR | 状态 | 说明 |
|---|---|---|
| FR-001 演示数据-用户 | <!-- T7 --> | |
| FR-002 演示数据-角色部门租户 | <!-- T7 --> | |
| FR-003 演示数据-内容 | <!-- T7 --> | |
| FR-004 demo 功能删除 | 🔄 T2/T3/T4 完成（2026-12-29） | DB 面收口（T2）；**代码面收口（T3/T4）**：后端 53 文件（三套+websocket demo+SseController 裁剪+ErrorCodeConstants 11 常量——审视轮补入）+前端 9 文件（视图/API 四目录+sse API 裁剪）；**契约面（T5）完成**——FR-004 全三部齐；走查层留 T11 终验（console 零"未找到视图组件"）；复审 P2 pay demo 菜单树（114/349/583/584）种子残留仍留 T6/T7 裁量 |
| FR-005 死重清理 | ✅ T1 完成（2026-12-29） | 范围扩展（用户拍板非静默）：①sql/tools 同批整删（方言配套工具，四家外部规范证据）②banner 包+imports 注册行（启动广告清零）③application.yaml admin-ui 死值行；spec FR-005 已同步修正（10→9 目录+tools 注记）；UPSTREAM.md 六行登记 |
| FR-006 首页净化 | <!-- T9 --> | |
| FR-007 契约同步 | ✅ T5 完成（2026-12-29） | openapi.json 重生成（demo 51 路径零出现+get-config 保留——复审 P2 勘正：原"52"失实）+gen:api 类型收敛+check:api 断言绿+typecheck 复跑绿；契约测试 3/3 兼载 T3 运行时验收（Spring 上下文启动）；插曲：target 陈旧字节码首轮红（NoClassDefFoundError）→清理复跑绿 |
| FR-008 生产基线登记 | <!-- T8 --> | |
| FR-009 种子同步 | 🔄 T2 完成（2026-12-29） | demo 段种子改写：**净删 222 行（git +1/−223；非空净删 212——复审 P1 勘正：原登记 143 为五表区段非空行数误作总数）**，构成=菜单 24+role_menu 45+五表区段非空 143+套餐旧行 1（非空合计 213）+结构平衡断言（BEGIN/COMMIT 43:43）+独立验证库全量导入七项断言；**演示数据段（T6/T7）待做**；上游预存 64 条悬空 role_menu+pay demo 菜单树（复审 P2）登记 T6/T7 裁量 |
| FR-010 备份纪律 | 🔄 T2 完成（2026-12-29） | temp/t2-backup 四件（五表全量/三系统表/253 引用行专档/种子编辑前快照）——**已按 temp 纪律收尾删除（复审 P3 勘正：过程落会话实录，非现存可恢复副本）**；DROP 前可恢复副本当时落实；T7 复用此模式 |
| FR-011 营养导航骨架 | <!-- T10 --> | |
| FR-012 占位页 | <!-- T10 --> | |

- 遗漏/偏差清单：
  - T2 范围修正：demo03 段 8 行菜单（536/549-555）补入——tasks 起草时 id 枚举遗漏（spec FR-004 明文含 demo03），种子亲验发现，用户拍板补入全集
  - T2 实施偏差：role_menu 本地实数 253 条 vs 种子 45 条（运行态演示租户角色累积，构成 ×13 非原文 ×14——复审 P3 勘正）——按 menu_id 维度全覆盖删除，无遗漏
  - T2 发现移交①：上游种子预存 64 条悬空 role_menu（menu_id 1679-1858/12570 段，被上游裁剪模块的残留授权）——非本次引入，登记 T6/T7 演示数据清理时裁量
  - T2 发现移交②（复审 P2）：**pay demo 菜单树种子残留**——id 114"支付"目录+349"接入示例"（component=pay/demo/index）+583/584 案例+role_menu 6 行+套餐 111 数组含 4 id，本地 DB 该树已删（003 T003 前序引入的双轨不一致）；伴生残留 infra_job id=33 demoJob/oauth2 client 41-42（yudao-sso-demo）/sms template 12（demo 模板）——均移交 T6/T7 演示数据清理裁量（spec FR-004 字面范围不含 pay demo，T2 无违规）
  - T2 工具坑：种子 demo 表区段位于文件末尾，区段式脚本删除吞掉收尾 `SET FOREIGN_KEY_CHECKS=1`——对照原文补回；BEGIN/COMMIT 平衡断言入 verify（memory/pitfalls.md 登记）
  - T2 登记勘误（复审 P1）：种子净删行数原登记"143"失实——实数 **222 行（git +1/−223，非空 212）**；143 实为五表区段非空行数被误作总数，四处登记（PR 正文/CHANGELOG/commit message/tasks）同步勘正（commit message 不改历史，以本清单+核记承载）
  - **T3 范围补入（2026-12-29 实施拍板——计划审视轮发现，同 T2 demo03 段补入先例）**：ErrorCodeConstants 11 个 demo 错误码常量（官方五步法第三步明文"删除 ErrorCodeConstants 类中相关错误码"，tasks 起草遗漏；全仓零引用 grep 实证，种子 system_error_code 表零 demo 行无需 DB 侧动作）
  - **T4 范围偏差（2026-12-29 计划期实锚发现）**：`api/infra/sse/` 裁剪不整删——保留 getSseConfig/SseConfigRespVO/closeSseConnection 通道 API，删 sendSseDemo/SseDemoSendReqVO 演示 API；动因=push-form.vue（系统通知真实业务页）import getSseConfig，任务原文"整删"会编译红；与 plan"删页保通道"拍板同向；web/UPSTREAM.md 已登记
  - **T5 数字勘正（2026-12-29，复审 P2-1 二次勘正）**：demo 契约路径实数 **51 条**（demo01 7+demo02 **6** 含 /list+demo03 **37**+sse/send-demo 1）。**双重勘错如实记载**：①计划首轮统计 51 即正确；②实施注记曾"勘正"为 52 并自报分项 demo02 5/demo03 39——该勘正本身失实（分项一多一少，总数对不上），复审代理 JSON 逐段计数+主线程亲验（`git show origin/main` 逐段 grep）确认 51/6/37。grep 断言模式不受影响（前缀覆盖，双零仍成立）。四处登记（tasks 注记/FR-007 行/CHANGELOG/commit message）同步勘正（commit 不改历史，以本清单+核记承载）
  - **T3 数字勘正（2026-12-29，复审 P2-2）**：三套四目录文件数实数 **47**（原登记"三套 48"失实；加总算式 47+3+1+2=53 与 commit 总数自洽——原 tasks 分项加总 54 自相矛盾）。四处登记（commit message/server UPSTREAM:55/tasks 注记/CHANGELOG）同步勘正
  - **T8 移交（2026-12-29，复审 P3-1）**：`yudao.demo: false` 演示模式开关键（application-dev.yaml:208/application-local.yaml:269）+框架 `DemoFilter`（@ConditionalOnProperty("yudao.demo")，@ConditionalOnMissingBean 过滤链兜底）——变更集外 vendored 项，值为 false 不激活、FR-004 字面不含；004 生产化语境下登记 T8 生产基线清单裁量（生产 yaml 键处置口径）
  - **T5 工具坑（pitfalls 候选）**：删除源文件后 `mvn compile` 增量编译不清理 target 中孤儿 .class——MyBatis ClassPathMapperScanner 扫描踩陈旧 demo 字节码报 NoClassDefFoundError（编译绿≠测试绿）；处置=find 删陈旧 .class 复跑即绿；防再发=涉及删除类的批次先 `mvn clean` 或清 target（与 12-29"删 yaml 键运行红"同族：编译绿≠运行绿，防线在契约测试的完整上下文）
- 用户豁免项（如有）：
