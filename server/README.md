# server/ —— 膳食营养分析系统后端工程

基于芋道（ruoyi-vue-pro 精简版）vendored 的 Spring Boot 单体后端。上游来源、引入锚点、许可证与全部本地修改记录见 [UPSTREAM.md](./UPSTREAM.md)（provenance 登记文件）。

## 环境要求

- JDK 21（maven-enforcer `[21,)` 锚定，字节码 major 65）
- Maven 3.9+
- MySQL 8.4 / Redis 7.4——仓库根目录 `docker compose up -d`（端口 127.0.0.1:13306/16379，与 CI service 容器同构）；环境变量复制根目录 `.env.example` 为 `.env`

## 模块结构

```
server/
├── yudao-dependencies/          # BOM 依赖版本管理（无 parent，版本锚定声明处）
├── yudao-framework/             # 技术组件层（14 个 spring-boot-starter：web/security/mybatis/redis/...）
├── yudao-module-system/         # 系统管理模块（用户/角色/部门/租户/菜单/字典等）
├── yudao-module-infra/          # 基础设施模块（文件/配置/代码生成/定时任务/API 日志等）
├── yudao-server/                # 启动聚合模块（application*.yaml、OpenApiSpecTest）
├── sql/mysql/                   # 官方初始化 SQL（ruoyi-vue-pro.sql + quartz.sql，唯一保留方言）
├── style/checkstyle.xml         # 自建 Checkstyle 规则集
└── docs/openapi.json            # OpenAPI 契约黄金文件（OpenApiSpecTest 断言对象）
```

## 构建与测试

```bash
# 编译（全 21 模块）
mvn compile

# 契约导出：重生成黄金文件 docs/openapi.json（compose 双 healthy 前置）
mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true -Dsurefire.failIfNoSpecifiedTests=false

# 契约断言：黄金文件与代码零漂移（漏 regen 即红；mvn verify 单命令全含 lint+断言）
mvn test -Dtest=OpenApiSpecTest -Dsurefire.failIfNoSpecifiedTests=false

# 后端 lint（Spotless+Checkstyle，白名单仅自建代码） / 格式化
mvn spotless:check checkstyle:check
mvn spotless:apply
```

## 启动

```bash
mvn install -DskipTests          # 聚合根无法直接 spring-boot:run，先 install（约 2.5 分钟）
cd yudao-server && mvn spring-boot:run -Dspring-boot.run.profiles=local   # 48080
```

## 契约管线

后端 `OpenApiSpecTest` 导出 OpenAPI 黄金文件（`docs/openapi.json`，键序规范化保证确定性）→ 前端 `web/` 侧 `pnpm gen:api` 生成 TypeScript 类型 → `pnpm check:api` 断言一致（CI frontend job 断言链）。契约变更时：先 `-Dopenapi.write=true` 重生成，再跑前端 `gen:api`。

## 开发纪律入口

- 提交/分支/PR 规范与治理链：仓库根 `CODEBUDDY.md`
- vendored 代码修改/删除登记义务：[UPSTREAM.md](./UPSTREAM.md)
- 许可证：上游 MIT（`LICENSE` 文件保留，MIT 义务边界详见 UPSTREAM.md 合规注记）
