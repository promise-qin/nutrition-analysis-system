# Plan: 000-scaffolding（项目脚手架）

<!-- last_reviewed: 2026-12-12（实施勘误注记补录：A.3 拉取路径 /v3/api-docs→all 与 surefire 标志——设计原文不改，勘误见注记与 tasks.md T6 完成登记；此前 12-09 评审门闭合：P3C 承载拍板 Checkstyle 路线——ContiNew Admin 规则集先例；P1×4+P2×6 审计修复同日完成） -->

**Status**: Approved（2026-12-08 用户评审确认——P3C 承载 Checkstyle 路线为最后一项，此前 FR-008 文档级占位/React 18/Node 22/审计 P1+P2 全修均已拍板）
**Input**: specs/000-scaffolding/spec.md（Approved, PR #19）；ADR 002 全部约束；芋道引入深度调研（七维度证据链+源码级安全复核）；P3C 承载专项调研（6 批检索+源码/目录级核验）

## 技术约束

- **技术栈**：后端 JDK 21 + Spring Boot 3.5 + Maven（vendor 芋道精简版 yudao-boot-mini 的 master-jdk17 分支线快照）；MySQL 8.4 LTS + Redis 7.4（本地 Docker Compose）。前端 Node 22 + pnpm + React 18+ + TypeScript + Vite SPA + antd 6 + ProComponents beta 3.1.14+（ADR 002 版本链锁定纪律）。
- **架构**：双工程（`server/` 后端 + `web/` 前端），OpenAPI 契约串联（ADR 002 决策 9）。**数据访问单点**：三端唯一数据通道 = 后端 REST API（芋道 WebProperties 约定的 `/admin-api` 与 `/app-api` 两前缀），任何端禁止直连 MySQL/Redis；后端内部数据访问收敛于芋道既有 Service/Mapper 层——本相位不预建任何数据访问抽象层（YAGNI，spec 拍板）。
- **数据**：本相位无业务数据模型（spec 非目标：禁止建模，防占位数据结构先入为主）。MySQL 仅承载芋道官方初始化脚本（system/infra 基础表）。
- **合规**：本相位无健康业务数据落库（多租户软隔离五条缓解纪律为切片 1+ 落地项）。芋道 MIT 许可允许免署商用；仓库留 `server/UPSTREAM.md` 记录来源仓库/分支/tag/commit/日期（升级与审计可追溯）。
- **芋道二开三纪律**（2026-12-08 引入深度调研拍板，生产项目踩坑实证来源——健康数据多租户场景下第 2 条为红线级）：
  1. **命名空间纪律**：自建业务表/类一律自有前缀（如 `nutrition_` 表前缀、业务类名与基座 system/infra 撞名即 Spring bean 冲突启动失败——云呼叫中心项目实证）
  2. **租户定时任务显式声明**：基座租户上下文靠切面注入，`@Scheduled` 方法上切面不生效，多租户任务会**静默查错租户**——定时任务统一走 Quartz JobHandler + 显式租户声明（显式优先于框架隐式）
  3. **yudao-server 纯度**：业务代码永不进 `yudao-server`（只做聚合依赖+配置）、不跨模块 import 另一模块 service 实现、新模块包名须在扫描基准包内

## 技术方案

### A. 后端工程（→ FR-001 / FR-005）

1. **引入形态：git subtree --squash vendor 芋道精简版**（2026-12-08 深度调研升级拍板——业界 vendor 场景成熟方案，三独立信源一致）。以 `git subtree add --prefix=server <精简版仓库> <tag> --squash` 引入 yudao-boot-mini（gitee.com/yudaocode/yudao-boot-mini，master-jdk17 分支线，锁 `v2026.11(jdk17/21)` tag 快照，对应 commit `9be291b8976509ce2e5efd57f71c51f6abb2a510`——tag 名含括号与斜杠，Windows shell 下务必引号包裹或直接锚 SHA），之后作为本项目工程直接演进。要点：
   - `--squash` 只带一个引入 commit，不带入上游 12,000+ 提交历史（历史轻、PR-squash 治理兼容）；代码是普通文件，CI/克隆零特殊处理
   - **上游更新通道（按需触发，不做例行追新）**：上游月度发版后，若含安全相关修复，`git subtree pull ... <新tag> --squash` 拉取——更新以 reviewable merge diff 呈现，人工审读安全相关变更后再合入
   - **trailer 保真风险（源码级实证，2026-12-08 审计修正）**：`subtree pull --squash` 靠 `git log` 搜 `git-subtree-dir:` trailer 定位上次同步点——trailer 所在 commit 被合并丢失时会报 "Can't squash-merge: 'server' was never added"（Stack Overflow 9777564，根因与 PR-squash 流同构）。**保真与兜底三重**：①subtree 相关 PR 合并时保留默认 squash message（GitHub 单 commit PR 的 squash 默认带原 commit body，trailer 随之留存）②`server/UPSTREAM.md` 记上游 SHA（已拍板的溯源双轨）③失败恢复：`git subtree split --rejoin --prefix=server` 重建同步点（SO 46055656 解法）；首次 pull 前先 `git log --grep 'git-subtree-dir'` 验证可寻——验证命令落 tasks 相位
   - **溯源双轨**：`server/UPSTREAM.md`（人可读 provenance：上游地址/分支/tag/commit/引入日期/许可证/本地修改摘要——业界 VENDORED.txt 同型）+ subtree squash commit trailer（工具可读）
   - **安全治理配套**：vendored 代码手工登记 SBOM（依赖扫描器默认看不见 vendored 代码——已知扫描盲区）；advisory watch 待办已登记 pending-rules（订阅上游 release 节奏，月度人工对照安全公告）
   - 依据：git-automation.com 供应链安全指南、cnblogs.com/lostin9772（subtree 操作规范）、safeguard.sh"Git subtree or a plain copy"对比文、玄盾安全"开源框架二次开发安全规范"
   - 为什么是精简版：system+infra 两模块 + framework + dependencies + server，与我们需求精确匹配（PRD 已裁 pay/bpm/member/report 等；**CVE 分布实证模块裁剪=攻击面收窄**——已披露 8 个 CVE 全部位于被裁模块或不用的 yudao-cloud/老版本）；未来需要某模块时按官方《迁移模块》文档从完整版复制（官方口径 5-10 分钟）；官方版本矩阵（GitHub README 2026-12 实查）：master-jdk17 = JDK 17/21 + Spring Boot 3.5，上游活跃（月度发版 v2026.07→11 五连发、12-07 仍在推送）
   - MIT 允许 vendor；我们是深度二开（管理屏 React 重建、业务模块自建），升级须人工审读
   - 社区共识完整版"太大太重"（64.7 万行/19 模块；精简版即官方裁剪答案）
   - **被否选项**：①完整版引入后裁剪（删除面大、"内置模块太多"是社区实证整合痛点）②裸复制（无结构化上游 diff 通道、无 trailer 溯源——safeguard.sh 对比文判定仅适合"小而不变"文件）③git submodule（agent 操作复杂度高、CI 需 recurse）④Maven 依赖引入（芋道是应用框架非类库，不发布全量到 Maven Central）
2. **目录结构**：`server/` 下保持芋道原结构（yudao-dependencies / yudao-framework / yudao-module-system / yudao-module-infra / yudao-server / sql/），vendor 时剥离 `yudao-ui`（Vue 前端，不进本仓——前端独立 `web/` 工程）。`server/UPSTREAM.md` 记快照来源。自建业务模块（yudao-module-nutrition 等）**本相位不建**（spec 非目标禁业务，最小实现）。
3. **OpenAPI 构建期落盘（黄金文件测试法）**：`OpenApiSpecTest`（`@SpringBootTest` + MockMvc 拉取 `/v3/api-docs`——**实施勘误 2026-12-12**：芋道注册 3 个 GroupedOpenApi 后 springdoc 默认全量分组失效，实际拉 `/v3/api-docs/all`；全 reactor 跑须补 `-Dsurefire.failIfNoSpecifiedTests=false`；见 tasks.md T6 完成登记）。
   - 导出模式：`mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true` 重写 `server/docs/openapi.json`
   - 断言模式（默认跑法）：生成 spec 与黄金文件 pretty-diff，不一致即测试失败
   - 不监听端口、不部署服务实例；测试上下文依赖 compose 提供的 MySQL/Redis（本地先 `docker compose up`，属开发环境依赖而非服务运行时依赖——满足 FR-001"不依赖服务启动"）
   - 依据：业界同型实证（JuliusYolo BetterBoard 方案：MockMvc 拉 spec 与 checked-in 文件 diff，普通测试跑法进 CI）；**被否**：springdoc-openapi-maven-plugin（integration-test 阶段启动完整应用实例再拉 spec——违背"不依赖服务启动"意图，且端口冲突是文档明示的坑）
4. **版本早失败（spec Edge Case 1 落点）**：`maven-enforcer-plugin`（`requireJavaVersion` 锚 JDK 21）——构建早期对低版本 JDK 给出可读失败，不静默产出错产物。

### A2. 同步引擎占位（→ FR-008）

**文档级占位（2026-12-08 评审拍板，零代码——spec"不实装，实装在切片 3"）**：本 plan 契约变更节显式留出同步引擎契约位（见该节）；切片 3 的 sync spec 撰写时引用该位置回填实体契约。不建空目录/空接口壳（"壳不进 000"拍板精神 + YAGNI）。

### B. 前端工程（→ FR-002）

1. `web/`：Vite + React + TypeScript + antd 6 + ProComponents，pnpm 管理。
2. pnpm scripts：`dev` / `build` / `typecheck` / `lint` / `gen:api`（openapi-typescript 从 `../server/docs/openapi.json` 生成 `src/api/types/`）。
3. 生成类型目录 gitignore（spec FR-002 场景 3：产物零入库）；typecheck 前置依赖类型生成（先 `gen:api` 再检查，spec 变更不同步即编译红）。
4. **版本早失败（spec Edge Case 1 落点）**：`package.json` `engines` 字段声明 Node 22/pnpm 版本要求 + pnpm `engine-strict` 拦截低版本安装（可读错误，不静默产出错产物）。

### C. 契约管线（→ FR-003）

- **契约载体 = 黄金文件**：`server/docs/openapi.json` 入库（契约变化以 diff 形式出现在 review 中，与引起它的代码同 PR——黄金文件法核心收益）。
- 同步断言链（三层）：
  1. 后端：`OpenApiSpecTest` 默认跑法（改接口不同步 spec → `mvn test` 红，非零退出）
  2. 前端：`gen:api` 重生成 → `typecheck`（spec 与类型不同步 → 编译错误）
  3. CI：backend job 含 1，frontend job 含 2
- **三坑断言**（ADR 002 决策 6 落地，tasks 相位定具体形态）：
  1. date-time 统一 string：OpenApiSpecTest 附加断言（spec 中 format=date-time 的 type 恒为 string）+ 前端 API 层单点 zod 解析（本相位仅建占位约定）
  2. record required：**自定义 ModelResolver 方案**（2026-12-08 审计修正——原稿配置键未经验证，已删）：主路径=Bean Validation 注解（@NotNull 等自动映射 required，springdoc"契约即校验"默认行为）；兜底=自定义 `ModelResolver` 子类重写 `resolveRequiredMode`（`AUTO → REQUIRED` 全局默认必填，`@Schema(requiredMode = NOT_REQUIRED)` 显式豁免）；注意 `@Schema(required=true)` 已废弃（1.6.14+ 用 requiredMode）。具体按芋道 springdoc 版本实配（tasks 相位）
  3. 禁改名注解：源码扫描断言（序列化名=字段名）；**扫描作用域限定自建代码**（vendored 存量不扫）；芋道实际 JSON 库（Jackson/Fastjson2）vendor 后核实，改名注解形态随之定（@JsonProperty / @JSONField）——机械检查形态 tasks 相位定（独立小脚本或 lint 规则）

### D. lint（→ FR-004）

- 后端 **Spotless（palantir-java-format，pin 显式版本）+ Checkstyle（maven-checkstyle-plugin + P3C 风格规则集）**（2026-12-08 专项调研拍板——回归 spec FR-004 字面"Checkstyle（P3C 规则集精简版）"）。
- **规则集来源**：以 ContiNew Admin 的 `ocn-checkstyle.xml` 为基础裁剪（github.com/continew-org/continew-admin/tree/dev/style，Apache-2.0）——该规则集**明确声明遵循《阿里巴巴 Java 开发手册》黄山版（P3C）**，且 ContiNew 是与我们同型（Spring Boot 3 多租户中后台、声明遵循 P3C）的活跃开源先例，三道门禁组合（Spotless 格式+Checkstyle 规约+SpotBugs 缺陷）同构可循。取用时注明来源（UPSTREAM 溯源纪律同型）。
- **被否选项**（本轮调研证据）：①p3c-pmd 2.1.1 + maven-pmd-plugin 3.13.0——PMD 6.x 引擎官方已停支持（6.55.0 后 unsupported，docs.pmd-code.org 生命周期文档）+ p3c 官方仓库停更（2024-08 后零提交，repocharts 实证）= 双冻结栈，插件锁死老版本；②loong95/p3c-pmd-jdk21（PMD7+JDK21 移植）——个人维护者、Maven Central 显示 0 组件使用、无社区背书，不满足新依赖人工审查红线；③官方 Checkstyle 版 P3C 规则集——p3c 仓库 rulesets/java 目录实查仅有 10 个 PMD 规则集文件，不存在 checkstyle 实现（检索中声称存在者系虚构内容）。
- **作用域纪律（2026-12-08 审计新增，红线级）**：Spotless/Checkstyle 仅作用于**自建代码**（exclude `server/` vendored 目录或 include 反选自建包）——对 vendored 芋道数十万行跑格式化=全量重排、与上游 diff 永久断裂、subtree pull 冲突最大化（社区二开"三不纪律"第一条"不对上游代码跑格式化工具"实证）。vendored 代码质量依赖上游+advisory watch，不做本地格式化/规约改造。
- **palantir-java-format 版本 pin（2026-12-08 审计新增）**：显式锁定版本——Spotless 在不同 JDK 上自动选择不同 palantir 版本（Java 21→2.57.0，Apache maven-parent 为此 pin 2.56.0 的实证），JDK 小版本差异会导致格式红绿不定；pin 保证本地/CI 格式确定性。
- 前端 ESLint flat + Prettier（维持 spec 拍板）；SpotBugs 缺陷检查切片 1 前置、SonarQube 不引入（维持 spec 拍板）。

### E. 本地环境（→ FR-005）

- 仓库根 `docker-compose.yml`：mysql:8.4 + redis:7.4，各自 healthcheck（mysqladmin ping / redis-cli ping），命名数据卷持久化；后端 `application-local.yaml` 指向 localhost 默认端口，端口可配置覆盖（spec Edge Case：不硬编码）。**宿主端口映射取非默认（如 13306/16379）**——防与本机既有 MySQL/Redis 服务冲突（本地开发常见坑，2026-12-08 审计采纳）。
- compose 服务失败时后端启动应给出明确诊断（spec Edge Case——芋道现有连接错误信息可读性 tasks 相位验收）。

### F. 治理回填（→ FR-006）

- CODEBUDDY §3 构建命令回填（真实命令：后端 mvn、前端 pnpm、compose、契约导出/断言）——agentsmd-lint 的 dev-env/test 两项 error 自消（SC-003 验收）。
- frontend-web 端级规则正文填充（以真实命令为锚）；desktop/mobile 壳与规则填充维持挂切片 3（spec FR-006 拍板）。
- `memory/open-facts.md` scaffolding-000 → decided（implement 收尾标准动作：登记表改状态 → 跑 doc_consistency → C6 红出引用者逐个修）。

### G. CI 扩展（→ FR-007）

- 现有四 job（治理/自审/秘密扫描/依赖）基础上新增：
  - **backend job**：JDK 21 + Maven 依赖缓存 + MySQL/Redis service 容器 + `mvn verify`（含 OpenApiSpecTest 断言与 lint）
  - **frontend job**：Node 22 + pnpm 缓存 + `gen:api` → `typecheck` / `lint` / `build`
- 契约破坏性变更红绿路径（spec 用户故事 3 场景 1）：改接口不同步 spec → OpenApiSpecTest 失败 → backend job 红。

## 数据模型

无（spec 非目标：禁止业务建模）。MySQL 仅芋道官方初始化脚本建 system/infra 基础表，本相位不设计任何表结构。

## 契约变更

本相位无业务契约（首个业务 API 契约属切片 0，spec 非目标明示）。管线载体说明：`server/docs/openapi.json` 黄金文件（入库，契约 diff 可 review）+ 前端 `src/api/types/`（gitignore，构建期生成）。`specs/000-scaffolding/contracts/` 本相位不建（无契约内容可写）。

**同步引擎契约占位（→ FR-008）**：契约位在此留白——切片 3 sync spec 撰写时回填实体契约（桌面离线同步接口、冲突语义、墓碑协议等）；本相位零契约零代码，仅此声明作为 FR-008 的可追溯落点。

## 风险与权衡

1. **芋道安全基线（2026-12-08 源码级复核；同日审计修正计数）**：
   - CVE 全景：已披露 10 个 CVE——9 个位于被裁剪模块或不用的 yudao-cloud/老版本（report GoView SQL 注入 CVE-2026-97321 / pay 回调越权 CVE-2026-97324 / CRM-ERP IDOR CVE-2026-57949-57950 / cloud BPM CVE-2026-58448 / AI SSRF CVE-2026-110610 / mp 路径穿越 CVE-2025-2742/2743/2744）；**1 个（CVE-2025-2708）属 infra 模块**——但为 2.4.1 老版本问题且后续版本已修复（#1146→#1188 报告链实证"路径穿越已修复"），v2026.11 快照不受影响。**结论维持：引入面（当前快照）无未修复已知 CVE**；模块裁剪=攻击面收窄的实证成立
   - 范围内（system+infra）三态：**#1188 上传端点已修**（作者 2026-08-30 关闭 issue，当前源码无 @PermitAll + 流式写入，vendor 快照自动含官方修复）；**#1188 下载端点未加固**（`FileController.getFileContent` 仍带 @PermitAll + @TenantIgnore，作者视为设计选择——头像可接受、健康报告附件不可接受，成熟修法=鉴权门禁或短时效预签名 URL，挂切片 1 首个业务暴露前）；**#1350 FTP CRLF 注入未修**（isPathValid 仍不拒 \r\n——规避双保险：FTP client 永不启用 + 按 issue 官方建议补 ISO 控制字符拒绝，tasks 相位落地）
   - 模式性弱点：@PermitAll 滥用是芋道漏洞集中模式——vendor 后立即全仓 grep `@PermitAll` 清单化核对（哪些是设计合理的匿名端点、哪些需加权限），列入 000 tasks
   - 依据：GitHub issue #1188/#1350 + master-jdk17 源码直读（2026-12-08）、阿里云漏洞库/绿盟/vulnerabilities.etecs.ru
2. **上游单人主导（bus factor）**：YunaiV 7,582 commits vs 第二名 856，作者一人夜间维护——快照 vendor 后"作者停更不影响已拿到的代码"，风险对冲；代价是安全补丁须自己盯（advisory watch 待办已登记）+ 范围内未修 issue 可能等不到上游修复（#1350 自修）。
3. **vendor 锁死上游升级通道**（接受，subtree 缓解）：升级 = 按需 subtree pull + 人工审读。被否：submodule（操作复杂度）、完整版裁剪（删除面大）、裸复制（无结构化 diff 通道）。
5. **OpenApiSpecTest 依赖 DB/Redis 测试上下文**：本地需 compose 先起（FR-005 本就是开发环境标配）；CI 用 service 容器（标准做法）。风险点：芋道全模块 Spring context 启动较慢（数十秒级）——CI Maven 缓存缓解；若 context 因测试配置起不来（芋道自带 4285+ 单测用例，测试基建成熟，风险低），退路：测试 profile 定制/精简扫描范围（tasks 相位验证）。
6. **前端 React 大版本选择**：antd 6 peer 支持 React 18/19；plan 定 18+（稳妥线，评审拍板），具体版本 tasks 相位以 pnpm resolve 实锁（防幻觉版本号——新依赖人工审查纪律）。
7. **境内网络依赖拉取**：Maven 走芋道默认配置（含阿里云镜像）、pnpm 走 npmmirror registry；首次拉取慢属预期（spec Edge Case 口径：错误信息指明网络前置）。
8. **MySQL 8.4 对芋道 8.0 口径 sql 的兼容性**（2026-12-08 审计新增）：芋道官方口径"MySQL 5.7/8.0+"、sql 按 8.0 导出，8.4 移除了部分 8.0 默认行为——官方 sql 脚本在 8.4 的首次导入兼容性 = tasks 相位首跑验证点（失败则退 8.0，compose 镜像 tag 一行事）。
