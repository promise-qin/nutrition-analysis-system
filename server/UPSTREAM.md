# UPSTREAM —— server/ 上游溯源与本地修改记录

> 本文件是 `server/` 目录的 provenance 记录（Chromium `README.chromium` / 业界 VENDORED.txt 同型）：
> 上游来源、引入锚点、许可证、本地修改摘要与依赖清单（SBOM）。vendored 代码对依赖扫描器
> 不可见是已知盲区（ADR 003 / plan A.1"安全治理配套"），本文件以人可读 markdown 手工承载。
> 规则：**每次对 vendored 代码的本地修改（含删除/新增目录）逐条补记修改摘要**；subtree 拉取
> 上游更新后同步更新本表（T10/T17 等后续任务落位的 vendored 配置改动均在此登记）。

## 上游来源

| 项 | 值 |
|---|---|
| 上游仓库 | https://gitee.com/yudaocode/yudao-boot-mini（芋道精简版，GitHub 镜像 yudaocode/yudao-boot-mini） |
| 分支 | master-jdk17（JDK 17/21 + Spring Boot 3.5 线） |
| 引入 tag | `v2026.11(jdk17/21)`（2026-11-30 发；tag 名含括号斜杠，Windows shell 需引号——直接锚 SHA 最稳，plan A.1） |
| 引入 commit | `9be291b8976509ce2e5efd57f71c51f6abb2a510`（tag peel SHA，ls-remote 实测逐位一致，PR #26 核查） |
| 引入日期 | 2026-12-09 |
| 引入方式 | `git subtree add --prefix=server <仓库> 9be291b… --squash`（引入 commit trailer：`git-subtree-dir: server` / `git-subtree-split: 9be291b…`，PR squash 合并时须以 `gh pr merge --squash --body` 手工保留 trailer——plan A.1 保真三重兜底） |
| 许可证 | MIT（`server/LICENSE`，MIT 允许免署名商用，ADR 002） |
| 上游更新通道 | 按需 `git subtree pull … <新tag> --squash`（月度 advisory watch 对照 release notes，安全相关修复才拉，plan A.1；不例行追新） |
| 引入范围 | 精简版 = system + infra 两模块 + framework + dependencies + server + sql，pay/bpm/member/report 等被官方裁剪（CVE 分布实证模块裁剪=攻击面收窄，plan 风险 1） |

## 本地修改摘要（Local Modifications）

> 对照上游 `9be291b` 快照的全部本地改动。上游对应路径未来有改动时，`subtree pull` 会在此
> 列路径上出现 modify/delete 冲突——属预期成本，解法=冲突时 `git rm` 坚持（SO 48288670 口径）。

| 日期 | 路径 | 类型 | 原因 |
|---|---|---|---|
| 2026-12-09 | `yudao-ui/` | 删除 | Vue 前端不进本仓，前端独立 `web/` 工程（plan A.2） |
| 2026-12-09 | `.image/` | 删除 | 上游 README 截图 ~65 张 ~6.5MB，多为已裁模块界面图，零构建用途（2026-12-09 用户决策：杂项清理） |
| 2026-12-09 | `.gitee/` | 删除 | Gitee 平台 issue 模板，本仓托管在 GitHub（同上决策） |
| 2026-12-09 | `.github/` | 删除 | 上游 CI 配置与 issue 模板：GitHub 只执行根目录 workflows（KCP 实证），删除后 actionlint 扫描零歧义（同上决策） |
| 2026-12-09 | `script/` | 删除 | seata/sentinel/livekit-poc 等全版本生态演示脚本，多为本仓不存在的模块的演示（同上决策；根 pom `<modules>` 零耦合实证） |
| 2026-12-12 | `pom.xml` | 修改 | `java.version` 17→21（T3：pom 单点锚 JDK 21——本机已生效，CI 侧待 T12 backend job 落地同源生效；字节码 major 65 实证；用户拍板"顺手升 21"；根 pom 一处定义子模块全继承） |
| 2026-12-12 | `pom.xml` | 修改 | 新增 maven-enforcer-plugin 3.5.0（`requireJavaVersion` `[21,)`——版本早失败，不静默产出错产物，经 parent 链 20 模块生效；000-scaffolding plan A.4 / spec Edge Case 1） |
| 2026-12-12 | `yudao-server/pom.xml` | 修改 | 新增 spring-boot-starter-actuator 依赖（T5 健康端点——SB BOM 管版本免声明；落点依据=Spring 官方指向应用模块 + ContiNew 同型先例） |
| 2026-12-12 | `yudao-server/src/main/resources/application-local.yaml` | 修改 | master/slave 数据源与 redis 指向本地 compose（3306→13306、6379→16379）；密码改 `${MYSQL_ROOT_PASSWORD:nutrition_dev}` 与 compose 默认值同源（T5，.env 通道闭环） |
| 2026-12-12 | `yudao-server/pom.xml` | 修改 | 新增 spring-boot-starter-test 依赖（test scope，T6 OpenApiSpecTest 黄金文件测试——SB BOM 管版本免声明；落点依据=Spring 官方多模块指南"test 依赖声明在实际使用的子模块"+Maven 官方依赖机制共识） |
| 2026-12-12 | `yudao-server/src/test/`、`docs/` | 新增 | T6 自建工程基建测试（OpenApiSpecTest）与契约黄金文件 docs/openapi.json（本仓自建产物非上游内容，登记以对称记录 vendored 树内的新增路径——subtree pull 时无冲突风险） |
| 2026-12-14 | `pom.xml` | 修改 | 新增后端 lint 双插件（T10 / plan D）：spotless-maven-plugin 3.12.0（palantir-java-format 2.103.0 显式 pin）+ maven-checkstyle-plugin 3.6.0（checkstyle core 14.5.0 override），validate 阶段绑定，includes 白名单仅自建代码（OpenApiSpecTest/IsPathValidTest），vendored 存量零触碰 |
| 2026-12-14 | `yudao-dependencies/pom.xml` | 修改 | 该 BOM 模块无 parent 不继承根 pom，显式声明 spotless 插件（含白名单 includes 配置但本模块零 Java 源码零匹配、字面量版本）——否则 CLI 直调全 reactor 触发 Spotless 3.x 防误伤校验失败（T10 实测） |
| 2026-12-14 | `style/` | 新增 | T10 自建 Checkstyle 规则集 checkstyle.xml（ContiNew Admin ocn-checkstyle.xml 基础裁剪 5 项，Apache-2.0 来源与裁剪留痕见文件头注释；自建产物非上游内容） |
| 2026-12-14 | `yudao-module-infra/.../file/core/utils/FilePathUtils.java` | 修改 | T17：isPathValid 追加 ISO 控制字符拒绝（`Character.isISOControl`，\u0001-\u001F+\u007F-\u009F）——对应上游 issue #1350（FTP CRLF 命令注入）修复建议①，上游截至 v2026.11 未修；vendored 补丁，上游后续发版 advisory watch 对照点 |
| 2026-12-22 | `yudao-module-system/.../dept/DeptDO.java` | 修改 | 部门负责人清空修复（拍板 B，plans/20261222-dept-leader-clear.md）：`leaderUserId` 加 `@TableField(updateStrategy = FieldStrategy.ALWAYS)`——updateById 默认 NOT_NULL 过滤 null 致用户清空负责人静默不生效（001 复审 P2-1）。对应上游已知搁置 issue（Gitee I5TDYL 2022「null 的更新很麻烦」/ GitHub #990 2025-10「先暂时忽略，用途不大」）；模式同上游自身 DictDataDO.cssClass 字段级 ALWAYS 先例；红绿两态 DeptLeaderClearTest 实录；上游后续发版 advisory watch 对照点 |
| 2026-12-22 | `pom.xml`、`yudao-server/src/test/` | 修改/新增 | DeptLeaderClearTest 入 Spotless/Checkstyle includes 白名单（T10 lint 白名单后续扩容，复审 P2-1）+ 新增测试文件本身（自建产物非上游内容，登记以对称记录 vendored 树内新增路径） |
| 2026-12-29 | `yudao-framework/**/《芋道 Spring Boot XXX 入门》.md`（21 个） | 删除 | 004 T1 死重清理：上游教程文档，零代码引用（grep 实证；spec FR-005 对象）。参考 Sensenmann/GitLab 等成熟规范按功能单元整批删除 |
| 2026-12-29 | `sql/{db2,dm,highgo,kingbase,oceanbase,opengauss,oracle,postgresql,sqlserver}` + `sql/tools/` | 删除 | 004 T1：本仓仅 MySQL（compose/CI/种子初始化单一方言），9 个方言 SQL 目录及其配套工具同批删除（tools/ 含 convertor.py 转换器+7 方言子目录+非 MySQL 测试库 compose，功能与方言目录耦合，方言既删即死重——用户拍板+外部规范支持）。保留 `sql/mysql/`。已知悬空（注释级 F 类溯源信息，不动）：`SqlDialectUtils.java:2040` javadoc 提及 convertor.py；`codegen/sql/sql.vm:68` 神通部分注释提及 sql/tools/README.md（后者为证伪复审补记） |
| 2026-12-29 | `yudao-framework/yudao-spring-boot-starter-web/` banner 包（config/core/package-info）+ `resources/banner.txt` + `AutoConfiguration.imports` 第 6 行 | 删除 | 004 T1：启动横幅与启动广告（BannerApplicationRunner 每次启动打印 iocoder 文档链接+20 行模块广告）删除；Spring Boot 无 banner.txt 时静默回退内置默认（官方行为，零风险）。imports 注册行同批删除，编译+OpenApiSpecTest 上下文启动双验证 |
| 2026-12-29 | `yudao-server/src/main/resources/application.yaml` | 修改 | 004 T1：删除 `yudao.web.admin-ui.url` 死配置行（dashboard.yudao.iocoder.cn——Java 侧 `WebProperties.Ui` 零消费者）+ 其唯一占位符引用行 `springdoc.swagger.url`（swagger UI 展示字段，可选——删除后 Springdoc 无该字段即省略，启动占位符解析风险同批消解）；契约连锁：`docs/openapi.json` info.contact.url 键同步消失（黄金文件重生成，OpenApiSpecTest 断言绿） |
| 2026-12-29 | `yudao-framework/yudao-spring-boot-starter-web/src/main/java/cn/iocoder/yudao/framework/web/config/WebProperties.java` | 修改 | 004 T1 连锁修复：`adminUi` 字段加默认初始化器 `= new Ui()`（与同文件 `appApi`/`adminApi` 字段同款上游模式）——yaml 删除 `yudao.web.admin-ui.url` 后嵌套绑定无键，`@NotNull` 校验红（OpenApiSpecTest 上下文启动实锚发现：编译绿≠运行绿）；最小 diff 不动校验注解 |
| 2026-12-29 | `README.md` | 重写 | 004 T1：上游 488 行营销 README 重写为本仓工程说明（模块结构/构建命令/契约管线，溯源指本文件）。原"保留 README 防冲突"的权衡由 004 plan 方案 A 拍板取代——subtree pull 冲突面可控（git rm 坚持，SO 48288670 口径） |

| 2026-12-29 | `sql/mysql/ruoyi-vue-pro.sql` | 修改 | 004 T2：demo 段双轨删除（种子侧）——删 system_menu 24 行（83 死链目录/536-555 demo01-03 全三形态/565 WebSocket/25447-25448 SSE）+ system_role_menu 45 行（menu_id 引用）+ 五张 `yudao_demo*` 表 DDL+数据区段 + 套餐 111 menu_ids 数组移除 22 个 demo id（257→235 元素）；**净删 222 行（git +1/−223，非空 212——复审 P1 勘正口径）**；结构平衡断言 BEGIN/COMMIT 43:43+独立验证库全量导入七项断言（含收尾 `SET FOREIGN_KEY_CHECKS=1` 编辑缺陷自纠补回）。上游预存 64 条悬空 role_menu（1679-1858/12570 段）+pay demo 菜单树（114/349/583/584+role_menu 6 行+套餐 4 id——003 T003 前序本地已删而种子未删的不一致）非本次引入未动——T6/T7 裁量 |
| 2026-12-29 | `yudao-module-infra/.../{controller/admin/demo, service/demo, dal/dataobject/demo, dal/mysql/demo}`（47 文件——复审 P2 勘正：原"48"失实）+ `websocket/{DemoWebSocketMessageListener, message/DemoSendMessage, message/DemoReceiveMessage}` + `controller/admin/sse/vo/SseDemoSendReqVO.java` | 删除 | 004 T3：demo01/02/03 三套后端代码删除（官方五步法第三步）。`DemoWebSocketMessageListener` 为全仓唯一 `WebSocketMessageListener` 实现——删除后框架 `YudaoWebSocketAutoConfiguration` 集合注入收空 List（Spring 空集语义安全，`JsonWebSocketMessageHandler` 构造器遍历空集），OpenApiSpecTest 完整上下文启动实证无恙 |
| 2026-12-29 | `yudao-module-infra/.../controller/admin/sse/SseController.java` | 修改 | 004 T3 裁剪（拆壳保芯）：删 `send-demo` 演示端点+`DEMO_MESSAGE_TYPE` 常量+`SseDemoSendReqVO`，保留 `get-config` 通道端点（通知推送表单 push-form.vue 消费——"删页保通道"拍板）。保留面行为未变证明：契约重生成后 `infra/sse/get-config` 仍出现、OpenApiSpecTest 绿 |
| 2026-12-29 | `yudao-module-infra/.../enums/ErrorCodeConstants.java` | 修改 | 004 T3：删 11 个 demo 错误码常量（DEMO01_/DEMO02_/DEMO03_ 段，1_001_201_000-010）——官方五步法第三步明文项，tasks 起草遗漏由计划审视轮补入（偏差登记见 tasks.md）。种子 system_error_code 表 grep 实证零 demo 行，无需 DB 侧动作 |
| 2026-12-29 | `sql/mysql/ruoyi-vue-pro.sql` | 修改 | 004 T6：演示数据段全量清理（种子侧，与本地 DB 清理动作双轨——FR-009/SC-003）——**净删 4,383 行（10,168→5,785）**：用户 27+角色 19+部门 16+租户 4+套餐 3+role_menu 1,462（含 64 条上游预存悬空 role_menu 之 19 行 pay 树+1,443 演示角色段；64 悬空行随 DB 侧脚本兜底清）+user_role 27+user_post 9+站内信 95+infra_config 53（test2/eam/ai2 段，保留 2/7/8/9/10/13 六行生产基线对象）+dict_type 454+dict_data 2,084（保留 23+104 system_/infra_ 白名单）+infra_job 40（demoJob+39 被裁模块死重行，保留 25/26/27 handler 实存）+oauth2 client 3+sms template 9（test/demo/bpm 段）+sms_channel 3（含 AK 形态演示串——复审 P2-3 拍板删）+file_config 12（全"（示例）"行无真实凭证）+第五批演示内容表（notice 3/mail_account 4/mail_template 3/social_client 8/post 4+user_post 2——复审 P3-1 拍板一并清）+pay demo 树 menu 39 行（38 id 含重复 INSERT——用户二次拍板整树口径：demo 段 12+pay 正规段 26 与 live menu-cleanup 对齐）；保留白名单=admin/双系统角色/部门 100/租户 1/default 客户端。SC-003 前置实证 12 项全零（t006_verify 独立库导入即零演示）；结构断言 BEGIN/COMMIT 43:43+FK 收尾在位。种子 menu 3,444 vs live 176 整体漂移（另 24 模块 3,271 行）登记 pending-rules 独立任务 |
| 2026-12-30 | `sql/mysql/ruoyi-vue-pro.sql` | 修改 | 004 T7 红队补丁③/③b（种子侧）：admin 行修正——`dept_id` 103→100（103 在删除集内悬空修复）+`post_ids` '[1,2]'→NULL（岗位全删悬空）+nickname '芋道源码'→'系统管理员'+演示邮箱/手机（13aoteman@126.com/18818260272）→NULL+avatar 演示外链→NULL（复审 P3-2 补缝）；部门 100 根行——name '芋道源码'→'山东国康'+演示联系方式（15888888888/ry@qq.com）→NULL（**brand-cleanup 遗漏面勘正**：T007 只改了 DB 侧租户名，部门名 live+种子双侧均未改）；**复审 P2-2 补缝（同日第二批）**：租户 1 行 name '芋道源码'→'山东国康'+演示联系人（芋艿/17321315478/websites）置空（contact_name NOT NULL 约束适配空串）——FR-002 种子双侧同步原漏租户名；oauth2_client id=1 name '芋道源码'→'default'（live+种子双侧）。种子文件 '芋道源码' 零命中终态 |
| 2026-12-30 | `sql/mysql/quartz.sql` | 修改 | 004 T7 红队补丁①（种子侧）：QRTZ 三表 INSERT 削除 24 个幽灵 job 元组（8 job：payNotifyJob/payOrderSync/payOrderExpire/payRefundSync/tradeOrderAutoCancel/Receive/Comment/brokerageRecordUnfreeze——handler 类已随 T2-T4 删除，JobHandlerInvoker 按 JOB_NAME 找 bean 失败即 ClassNotFound，社区故障实录同型）；保留 3 个 handler 实存 job（accessLog/errorLog/jobLogClean——与 infra_job 白名单 25/26/27 同口径）；`QRTZ_SCHEDULER_STATE` 上游 MacBook 演示实例行删除（陈旧 checkin 数据）；qrtz_locks 2 行集群锁骨架保留。独立验证库 t7_seed_verify 全量导入零报错+行数断言（3/3/3/2/0） |
| 2026-12-30 | `yudao-framework/yudao-spring-boot-starter-web/src/main/java/cn/iocoder/yudao/framework/web/config/WebProperties.java` | 修改 | 004 T7 根修：**删除 `adminUi` 字段+`Ui` 内部类**（含 `@NotNull("Admin UI 不能为空")` 校验）——T1 期"加默认初始化器"修复不彻底：spring-boot:run（local profile）下 Spring Binder 将无源已知字段绑 null 覆盖构造器默认值；OpenApiSpecTest 同为 local profile 却绿（差异机制未定位——复审 P2-1 勘正：原归因"测试无 profile"失实，实测 `spring.profiles.active: local` 全局生效）；adminUi/Ui 全仓零消费者（grep 实证）故整删比保字段更干净；编译绿+起服绿双验证（13.5 秒启动零 ERROR）。T1 行 2026-12-29 的默认初始化器修复由此行取代 |
| 2026-12-30 | `sql/mysql/ruoyi-vue-pro.sql` | 修改 | 004 T8：register-enabled 关闭（种子侧，与 live DB 双轨——SC-003 防重建复活语义）——`infra_config` id=13 行 value 'true'→'false'（单值改写，`system.user.register-enabled` 键，AdminUserServiceImpl:136 消费：非 "true" 即抛 USER_REGISTER_DISABLED；ConfigServiceImpl 直读 DB 无缓存改行即生效）。用户拍板"现在关掉自注册"（生产基线④项提前落地，登记条目注明）。行内 name 字段上游复制粘贴瑕疵（'用户管理-账号初始密码'）不动 |

保留项说明：`pom.xml`/`lombok.config`/`.gitignore`（构建功能件）、`sql/mysql/`
（T4 官方初始化脚本依赖，唯一保留方言——方言目录与 sql/tools 已删，见上表 2026-12-29 行）、
`LICENSE`（MIT 随附义务）、`README.md`（已重写为本仓工程说明，见上表——上游原版 README
内容可对照引入 tag 查上游仓库）。

## 依赖清单（SBOM）

> 关键 BOM 依赖坐标（vendored `server/yudao-dependencies/pom.xml` 实读，2026-12-09）——
> 依赖扫描器看不见 vendored 代码（已知盲区），此节手工承载。版本锚定声明处：
> `server/yudao-dependencies/pom.xml` properties / `server/pom.xml` properties。
> **闭包核对（T15，2026-12-14）**：全 21 模块 `mvn dependency:tree` 实跑比对——17 条坐标中 15 条声明=解析一致（spring-boot 3.5.16 / mybatis-plus 3.5.18.1 / redisson 4.8.0 / druid 1.2.28 / dynamic-datasource 4.6.0 / springdoc 2.8.17 / knife4j 4.5.0 / fastjson2 2.0.66 / fesod 2.1.0-incubating / lombok 1.18.48 / mapstruct 1.7.0.Beta2 / hutool 5.8.48 / guava 33.8.0-jre / netty 4.2.21.Final / okhttp 5.5.1）；mysql-connector-j 实际解析 9.7.0（SB BOM 传递管理属实，实值已补入下行）；flowable 依赖树零命中（BOM 声明但未启用注记属实）。SBOM 缺项为传递链大量次级坐标（均非运行链关键项），维持"仅列关键项"口径不扩表。

| 坐标 | 版本 | 说明 |
|---|---|---|
| org.springframework.boot:spring-boot-dependencies | 3.5.16 | BOM 顶层导入（SB 3.5 线，JDK 17/21） |
| com.baomidou:mybatis-plus-bom（`mybatis-plus.version`） | 3.5.18.1 | ORM（含 mybatis 3.5.19 / jsqlparser 5.4 传递） |
| org.redisson:redisson（`redisson.version`） | 4.8.0 | Redis 客户端与分布式锁 |
| com.mysql:mysql-connector-j | 9.7.0（Spring Boot BOM 传递管理，无显式声明；解析实值 T15 核对补入） | MySQL JDBC 驱动（引入位置 `yudao-spring-boot-starter-mybatis`） |
| com.alibaba:druid（`druid.version`） | 1.2.28 | 连接池 |
| com.baomidou:dynamic-datasource（`dynamic-datasource.version`） | 4.6.0 | 多数据源 |
| org.springdoc:springdoc-openapi-starter-webmvc-ui（`springdoc.version`） | 2.8.17 | OpenAPI 契约生成（T6 黄金文件的引擎） |
| com.github.xiaoymin:knife4j（`knife4j.version`） | 4.5.0 | 接口文档 UI |
| com.alibaba.fastjson2:fastjson2（`fastjson2.version`） | 2.0.66 | JSON 序列化（业务代码主 JSON 库，T19 禁改名扫描的对象核实点） |
| org.apache.fesod:fesod-sheet（`fesod.version`） | 2.1.0-incubating | Excel 导入导出（EasyExcel 迁 Apache 后继） |
| org.projectlombok:lombok | 1.18.48 | 编译期代码生成 |
| org.mapstruct:mapstruct | 1.7.0.Beta2 | 对象映射 |
| cn.hutool:hutool-all（`hutool-5.version`） | 5.8.48 | 工具库 |
| com.google.guava:guava | 33.8.0-jre | 工具库 |
| io.netty:netty（`netty.version`） | 4.2.21.Final | 网络框架（传递面广，重点 watch 项） |
| com.squareup.okhttp3:okhttp-bom | 5.5.1 | HTTP 客户端 BOM |
| org.flowable:flowable（`flowable.version`） | 8.0.0 | 工作流引擎（精简版未启用，BOM 已声明——依赖树重点核对项） |

> advisory watch 重点坐标（芋道月度发版对照 release notes 时优先核对这些）：spring-boot /
> mybatis-plus / redisson / netty / springdoc / fastjson2 / druid / fesod。
