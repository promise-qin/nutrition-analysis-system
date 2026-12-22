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

保留项说明：`pom.xml`/`lombok.config`/`.gitignore`（构建功能件）、`sql/`（T4 官方初始化脚本依赖）、
`LICENSE`（MIT 随附义务）、`README.md`（上游月度发版必改文件，删除会放大 subtree pull 冲突面；
上游 README 内容见其自身，本仓对 server/ 的说明以本文件为准）。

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
