# Tasks: 000-scaffolding（项目脚手架）

<!-- last_reviewed: 2026-12-09（tasks 相位起草：按 plan.md 方案 A/B/C/D/E/F/G 拆解 + 审计遗留四项任务化；A2 同步引擎占位为文档级零代码，不立任务——见收敛表 FR-008） -->

**Input**: specs/000-scaffolding/plan.md（Approved，PR #20-22）；implement 每任务新会话（sdd-workflow §4）。
**任务→用户故事映射**：P1 = T1-T5 / T8；P2 = T6 / T7 / T9 / T10 / T11；P3 = T12-T15；审计遗留（plan 风险 1 + HANDOFF 衔接项）= T16-T18。

## 任务清单

- [ ] T1  subtree vendor 芋道精简版到 `server/`：`git subtree add --prefix=server https://gitee.com/yudaocode/yudao-boot-mini.git 9be291b8976509ce2e5efd57f71c51f6abb2a510 --squash`（锚 SHA——tag 名 `v2026.11(jdk17/21)` 含括号斜杠，Windows shell 需引号，直接锚 commit 最稳——plan A.1）；vendor 前核对上游最新 tag（v2026.12+）release notes 是否含安全修复，有则与用户确认是否上移锚点（advisory watch 精神）；vendor 后 `git rm -r server/yudao-ui/`（Vue 前端不进本仓——plan A.2）单独成 commit；落 `server/UPSTREAM.md`（上游地址/分支/tag/SHA/引入日期/许可证/本地修改摘要，初始为空表——T10/T17 的 vendored 配置改动逐条补记）；VENDORED 代码手工登记 SBOM（依赖扫描器看不见 vendored 代码——已知盲区，plan A.1 安全治理配套） → verify: `git log --grep 'git-subtree-dir' --oneline` 命中引入 commit；`ls server/` 含 yudao-dependencies / yudao-framework / yudao-module-system / yudao-module-infra / yudao-server / sql；`test -f server/UPSTREAM.md`
- [ ] T2  本地环境 compose：仓库根 `docker-compose.yml`——mysql:8.4 + redis:7.4，宿主端口 13306/16379（非默认防与本机既有服务冲突——plan E），healthcheck（mysqladmin ping / redis-cli ping），命名数据卷持久化 → verify: `docker compose up -d && docker compose ps`（双服务状态 healthy）          [P]
- [ ] T3  后端首次构建：JDK 21 下 `server/` 全模块编译通过；maven-enforcer-plugin `requireJavaVersion` 锚 JDK 21（版本早失败，不静默产出错产物——plan A.4 / spec Edge Case 1）；Maven 阿里云镜像按芋道默认配置核实可用 → verify: `cd server && mvn compile` exit 0          <!-- blocked by: T1 -->
- [ ] T4  芋道官方 sql 导入 MySQL 8.4 兼容性首跑（plan 风险 8 验证点——8.4 移除部分 8.0 默认行为；失败则退 mysql:8.0 镜像 tag，一事一行改动）：导入 `server/sql/` 下官方初始化脚本（文件名 vendor 后核实）建 system/infra 基础表 → verify: `docker compose exec -T mysql mysql -uroot -p"<root 密码，按 compose env>" < <sql 路径，vendor 后核实>` exit 0，且 `docker compose exec mysql mysql -uroot -p"<同上>" -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema NOT IN ('mysql','sys','information_schema','performance_schema');"` 返回表数 > 0          <!-- blocked by: T1, T2 -->
- [ ] T5  后端启动与健康检查：`application-local.yaml` 指向 compose（localhost:13306/16379，端口可配置覆盖不硬编码——spec Edge Case 2）；暴露/核实健康端点（actuator health 或芋道既有端点，实作时核实具体路径）；compose 未起时后端启动给出可读诊断而非长时间挂起（spec Edge Case 3） → verify: 后端启动后 `curl -sf http://localhost:48080/actuator/health`（端口/路径按核实结果调整）返回含 `"status":"UP"`；停 compose 再启动，日志输出数据库连接失败诊断信息          <!-- blocked by: T3, T4 -->
- [ ] T6  OpenApiSpecTest 黄金文件（plan A.3 / C）：`@SpringBootTest` + MockMvc 拉 `/v3/api-docs`（不监听端口、不部署服务实例）；导出模式 `mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true` 落盘 `server/docs/openapi.json` 入库；断言模式（默认跑法）=生成 spec 与黄金文件 pretty-diff，不一致即失败；测试类落 `yudao-server` 测试目录（工程基建测试，非业务代码——二开三纪律 3 不冲突）；测试上下文依赖 compose 的 MySQL/Redis（本地先 `docker compose up`） → verify: `cd server && mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true` 生成文件后 `git status --short` 显示 `server/docs/openapi.json` 待入库，再 `mvn test -Dtest=OpenApiSpecTest` exit 0          <!-- blocked by: T3, T4 -->
- [ ] T7  契约断言红绿验证（spec 故事 2 场景 1 / SC-002 本地面）：临时改一处后端接口（如给既有 VO 加字段）不更新黄金文件 → 断言红；复原 → 绿 → verify: 红绿两态退出码实录（`cd server && mvn test -Dtest=OpenApiSpecTest`：改接口后非 0，复原后 0）          <!-- blocked by: T6 -->
- [ ] T8  前端工程骨架 `web/`（plan B）：Vite + React 18 + TypeScript + antd 6 + ProComponents beta 3.1.14+，pnpm 管理；scripts：dev / build / typecheck（lint / gen:api 由 T9/T11 补）；`package.json` engines 声明 Node 22 / pnpm 版本 + engine-strict（版本早失败——plan B.4）；React 具体版本 pnpm resolve 实锁（plan 风险 6，防幻觉版本号）；新增依赖逐个过新包人审红线（registry 存在性/发布者/包龄/维护者/仓库链接——safety §2） → verify: `cd web && pnpm install && pnpm build && pnpm typecheck` 全部 exit 0；`pnpm dev` 后台启动就绪后 `curl -sf http://localhost:5173/` 返回 200（端口按 vite 默认，实作核实）          [P]
- [ ] T9  gen:api 类型生成管线（plan B.2 / C）：openapi-typescript 从 `../server/docs/openapi.json` 生成 `src/api/types/`；生成产物目录入 .gitignore（零入库）；typecheck 前置依赖类型生成（先 gen:api 再 typecheck——spec 与类型不同步即编译红） → verify: `cd web && pnpm gen:api && pnpm typecheck` exit 0，且产物已生成时 `git status --short` 不出现 `src/api/types/`（SC-004）          <!-- blocked by: T6, T8 -->
- [ ] T10  后端 lint（plan D）：Spotless（palantir-java-format 显式 pin 版本——防 JDK 小版本间自动选版漂移）+ Checkstyle（maven-checkstyle-plugin + ContiNew Admin `ocn-checkstyle.xml` 基础裁剪，注明 Apache-2.0 来源——UPSTREAM 溯源纪律同型）；**作用域红线：仅自建代码**（exclude `server/` vendored 目录——对数十万行 vendored 代码跑格式化 = 与上游 diff 永久断裂、subtree pull 冲突最大化）；插件配置对 vendored pom 的本地修改记 `server/UPSTREAM.md` 修改摘要 → verify: `cd server && mvn spotless:check checkstyle:check` 干净骨架 exit 0；临时引入一处违规（超长行或命名违规）后非零退出（spec FR-004 两场景）          <!-- blocked by: T1 -->
- [ ] T11  前端 lint（plan D）：ESLint flat config + Prettier 配置与 `pnpm lint` script → verify: `cd web && pnpm lint` 干净骨架 exit 0；临时引入一处违规后非零退出          <!-- blocked by: T8 -->
- [ ] T12  CI backend job（plan G）：`.github/workflows/` 扩展——JDK 21 + Maven 依赖缓存 + MySQL/Redis service 容器（含官方 sql 导入步骤）+ `mvn verify`（含 OpenApiSpecTest 断言与 Spotless/Checkstyle） → verify: 试验分支 push 开 PR，backend job 绿（`gh pr checks` 或网页 Actions 页确认）          <!-- blocked by: T4, T6, T10 -->
- [ ] T13  CI frontend job（plan G）：Node 22 + pnpm 缓存 + `pnpm gen:api` → `typecheck` / `lint` / `build` → verify: 同上形态，frontend job 绿          <!-- blocked by: T9, T11 -->
- [ ] T14  CI 契约破坏性变更红绿（spec 故事 3 场景 1 / SC-002 CI 面）：在 T12/T13 已绿的试验分支上制造接口变更不同步黄金文件 → push → backend job 红；复原后绿 → verify: PR CI 红绿两态实录（同一 PR 追加 commit 或两个试验分支）          <!-- blocked by: T12 -->
- [ ] T15  治理回填（plan F / spec FR-006 / SC-003，implement 收尾任务）：CODEBUDDY §3 回填真实命令（后端 mvn、前端 pnpm、compose、契约导出/断言）；frontend-web 端级规则正文以真实命令为锚填充；`run_all` 的 agentsmd-lint dev-env/test 豁免配置解除；`memory/open-facts.md` `scaffolding-000` 翻 decided → 跑 `node checks/doc_consistency.js` → C6 红出引用者逐个修（CODEBUDDY §4.8 流程） → verify: `node checks/run_all.js` exit 0，且 agentsmd-lint 明细不再出现 dev-env/test 两项 error          <!-- blocked by: T5, T9, T10, T11 -->
- [ ] T16  审计遗留：@PermitAll 全仓清单化核对（plan 风险 1——芋道漏洞集中模式）：grep 全量 → 逐条判定（设计合理的匿名端点 / 需加权限项——如 #1188 下载端点 `FileController.getFileContent` 属已知需处理项，加鉴权门禁或短时效预签名 URL 挂切片 1 首个业务暴露前）→ 清单落 `specs/000-scaffolding/permitall-audit.md`（逐条带判定结论），结论记 `memory/decisions.md` 一行 → verify: `grep -rn "@PermitAll" server/ --include="*.java" | wc -l` 输出条数 = 清单文档条目数，且每条带判定结论          <!-- blocked by: T1 -->
- [ ] T17  审计遗留：isPathValid 控制字符拒绝补丁（plan 风险 1 / 芋道 issue #1350——FTP client 永不启用为第一道规避，补 ISO 控制字符 `\r\n` 拒绝为第二道）：先写 `IsPathValidTest`（含 `\r\n` 路径用例）确认红（复现先行），再打补丁转绿；vendored 代码本地修改记 `server/UPSTREAM.md` 修改摘要 → verify: 补丁前 `cd server && mvn test -Dtest=IsPathValidTest` 非零退出（红，实录），补丁后同命令 exit 0          <!-- blocked by: T1 -->
- [ ] T18  审计遗留：subtree trailer 可寻验证（plan A.1 三重兜底的验证命令落位）：含 T1 vendor commit 的 PR squash 合入 main 后，验证 `git-subtree-dir` trailer 随 squash message 留存（首次 pull 前的前置检查——trailer 丢失时 `subtree pull` 报 "was never added"） → verify: main 上 `git log --grep 'git-subtree-dir' --format='%h %s'` 命中引入记录；未命中则执行兜底③ `git subtree split --rejoin --prefix=server` 重建同步点（SO 46055656 解法，plan A.1）后再验          <!-- blocked by: T1（且须 T1 所在 PR 已 squash 合入 main） -->

## 收敛检查（implement 末尾必做）

<!-- 逐条对照 spec.md 的 FR，如实填写；不允许静默缺漏（大声失败原则）。 -->

| FR | 状态 | 说明 |
|---|---|---|
| FR-001 | | 落点：T3 / T5 / T6（构建 + 健康端点 + OpenAPI 构建期落盘） |
| FR-002 | | 落点：T8（dev / build / typecheck） |
| FR-003 | | 落点：T6 / T7 / T9（黄金文件 + 断言红绿 + 类型生成零入库） |
| FR-004 | | 落点：T10 / T11（两端 lint + 红绿） |
| FR-005 | | 落点：T2 / T4 / T5（compose + sql 导入 + 健康检查） |
| FR-006 | | 落点：T15（治理回填四项） |
| FR-007 | | 落点：T12 / T13 / T14（CI 扩展 + 契约破坏红绿） |
| FR-008 | | 文档级占位（plan 契约变更节留白，切片 3 sync spec 回填）——本相位零代码零契约，无任务 |

- 遗漏/偏差清单：
- 用户豁免项（如有）：
