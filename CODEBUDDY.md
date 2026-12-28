# 项目说明（CODEBUDDY.md）

> 本文件是 AI 的主事实源：每次对话自动加载。目标 ≤200 行，只放"每任务都需要"的内容。
> 注：本文件存在时 AGENTS.md 不被读取；@导入最多 5 层。

> **last_reviewed: 2026-12-28（003 归档+漂移顺带档）**（活文档集统一要求，C4 守护；改内容时同步更新——本次：003 归档联动+漂移顺带三处（003 tasks 实录路径改指 archive/CHANGELOG 同改/context-injection frontend-web 状态行改已重写）+004 spec 起草（Draft）+编号改写五处漏改修正（data-source 触发行改指 005）；上一轮同日 003 归档联动：implement 9/9 收口（T009），specs/ 只余 004 起位点；003 tasks 实录路径改指 docs/archive/specs/003-frontend-base/；下一功能=004 生产化清理 spec（芋道残留彻底清除——演示数据/死重/配置基线/首页净化），营养口径底座顺延 005。上一轮公开窗口+基座换轨双事件语义漂移清理；上一轮 000 归档联动；再上一轮 ADR 004 选线落地（[fact:data-source] 闸门改挂 005 data-model 相位前）；002-ui-design 收口归档；ADR 002 决策 2 已翻案见 docs/decisions/004-frontend-base-vue3.md）

## 1. 项目定位

专业膳食营养分析系统——**先 B 端、后 C 端**；B 端覆盖医院临床营养、营养咨询机构、学校/企业食堂、健身/减脂四类。因果链：四类机构痛点（口径不统一致结果不可复现 / 筛查-评估-干预-随访闭环靠人工传递 / 数据源分散授权不清 / 健康数据敏感需隔离审计）→ 三端分工（Web 机构管理与报告；桌面离线全功能本地计算联网同步；手机=浏览器响应式 Web 全功能+微信小程序扫码看报告）→ 11 项能力域（8 项用户勾选 + 3 项调研补全：筛查与 GLIM 诊断 / 系统集成 / 合规与数据安全）→ 约束（数据口径版本化、DRIs/指南/成分表授权、敏感信息与多租户合规）。

> 详细规划与来源：`docs/research/nutrition-system-planning.md`（需求因果链 / 机构×能力域矩阵 / 分期建议 / 待决项）。技术栈已定，见 `docs/decisions/002-tech-stack.md`（ADR 002）。

## 2. 目录地图
<!-- 一行一目录，指明用途与"谁在何时读"：
| 路径 | 用途 | 自动注入? |
| .codebuddy/rules/ | 行为规则（3 always + agent-requested） | always 全文 / 其余仅元数据 |
| .codebuddy/skills/ | session-close 收尾交接（HANDOFF 五节格式+悬空待办核对） | 元数据常驻，正文按需 |
| .codebuddy/hooks/ + settings.json | 6 个 hook 条目：双注入（SessionStart/UserPromptSubmit）+ 信号（PostToolUse SYNC-DUTY）+ 门禁（PreToolUse commit/git 操作门禁 + Write\|Edit 自保护 self_guard + Stop 收尾，HARD_BLOCK=true 阻断） | 程序化生效 |
| specs/ | SDD 活工件（每功能 NNN-目录：spec/plan/tasks） | 否，相位时读 |
| plans/ | 轻量计划（小任务） | 否 |
| checks/ | 可机械验证检查脚本（run_all 总入口：引擎 1 成熟 agentsmd-lint+引擎 2 自研 C1-C13+引擎 3 design.md lint，见 §3；render_facts 事实镜像生成；scan_hex_colors 色值扫描——002 T004/T005） | 否，verify 步骤引用 |
| server/ | 后端工程（芋道精简版 subtree vendored，溯源 server/UPSTREAM.md；T3 首建已过（mvn compile）、T6 契约黄金文件已落（OpenApiSpecTest+server/docs/openapi.json）、T10 后端 lint 已落（Spotless+Checkstyle 双插件+style/checkstyle.xml，白名单仅自建代码）） | 否 |
| web/ | 前端工程（Vite 8 + Vue 3 + TypeScript + Element Plus——yudao-ui-admin-vue3 基座 vendored 2026-12-25（ADR 004 基础设施零自研），溯源 web/UPSTREAM.md；T9 类型生成管线（gen:api/check:api）自 React 时代迁移沿用；pnpm 走 corepack+npmmirror 通道） | 否 |
| memory/ | 仓库级知识流水（决策/踩坑/术语/挂起事实与待办） | 否，按需查档 |
| docs/decisions/ | ADR 架构决策（团队共享） | 否 |
| docs/research/ | 研究报告归档 | 否 |
| docs/prd.md | B 端功能需求全景（SDD specify 输入；优先级 P0-P3+机构标记） | 否，功能开发前读 |
| docs/ecosystem-index.md | 生态资源索引（带评估结论，选型/取用外部资源时读） | 否 |
| docs/archive/specs/ | 已完成功能 spec 归档 | 否 |
| DESIGN.md | 视觉事实源（YAML token+九节+自检清单；**UI 工作前先读**——002 FR-023 三层防线之文件层，@google/design.md lint 校验） | 否，UI 任务时读 |
| temp/ | 一次性产物，收尾即删 | 否 |
| .github/ | 远程 CI 工作流（治理/自审/秘密扫描+backend/frontend 双构建 job，T12/T13）+ Dependabot + SECURITY/CODEOWNERS + PR 模板 | 否，CI 变更时读 | -->

## 3. 构建与测试命令
<!-- 技术栈已定（ADR 002：芋道 Java 后端+yudao-ui-admin-vue3 基座前端[ADR 004 翻案]+Electron+原生小程序）；下列命令中 000-scaffolding T3-T13 部分为 React 时代实录（见 docs/archive/specs/000-scaffolding/tasks.md）、003 T001-T008 为 Vue 基座实录（见 docs/archive/specs/003-frontend-base/tasks.md，2026-12-28 归档），T15 治理回填全链复跑（2026-12-14） -->
<!-- 环境要求：JDK 21（enforcer 锚）/ Maven 3.9+ / Node ^22.22.1 或 ≥24.11.0、pnpm ≥10.28.0（packageManager 钉 pnpm@12.29.0，engines 按 web/package.json）；compose 端口 13306/16379 与 CI service 容器同构（application-local.yaml 零改动跨环境同源） -->

**本地环境（后端依赖）**：`docker compose up -d`（MySQL 8.4→127.0.0.1:13306 / Redis 7.4→16379；`docker compose ps` 双 healthy 后可用）；环境变量复制 `.env.example` 为 `.env`（MYSQL_ROOT_PASSWORD，默认 nutrition_dev）
**后端构建**：`cd server && mvn compile`（T15 独立命令①，全 21 模块）
**后端起服**：`cd server && mvn install -DskipTests`（约 2.5 分钟，聚合根无法 spring-boot:run）后 `cd server/yudao-server && mvn spring-boot:run -Dspring-boot.run.profiles=local`（48080；运行验证语境 skip lint 不影响提交链——003 T001 偏差③实录口径）
**契约导出**：`cd server && mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true -Dsurefire.failIfNoSpecifiedTests=false`（T15 独立命令②，黄金文件 server/docs/openapi.json 落盘；compose 依赖前置）
**契约断言（test）**：`cd server && mvn test -Dtest=OpenApiSpecTest -Dsurefire.failIfNoSpecifiedTests=false`（漏 regen 即红；同前缀亦可 `mvn verify` 单命令全含 lint+断言——CI 口径）
**后端 lint**：`cd server && mvn spotless:check checkstyle:check`（白名单仅自建代码）；格式化 `mvn spotless:apply`（palantir apply 清理重排 import——T10 实证）
**前端 install**：`cd web && COREPACK_NPM_REGISTRY=https://registry.npmmirror.com corepack pnpm install`（本机通道；CI 走 pnpm/setup action——双通道一事实源，packageManager 三方锚一致）
**前端 dev**：`cd web && corepack pnpm dev`（`vite --mode env.local` 读 `.env`+`.env.local`，VITE_PORT=80——003 T001 实测口径，基座 vite config 端口以此为准）
**前端类型/契约/构建**：`corepack pnpm typecheck`（vue-tsc --noEmit） / `corepack pnpm gen:api`（黄金文件→src/api/types/） / `corepack pnpm check:api`（--check 断言，本地防漏 regen）/ `corepack pnpm build`（`build:local` 别名桥接，vite build）
**前端 lint**：`corepack pnpm lint`（eslint+stylelint+prettier 三件套串联，基座口径）；格式化 `corepack pnpm lint:format`（prettier --write）
<!-- 已实装（治理层）：node checks/run_all.js —— 三段检查链（引擎 1 成熟 agentsmd-lint+引擎 2 自研 doc_consistency C1-C13+引擎 3 @google/design.md lint DESIGN.md，详见 checks/README.md；引擎 1/2 零依赖，引擎 3 依赖 web node_modules、缺失降级 warn） -->
<!-- 已实装（002 T005 起；2026-12-26 T004 双轨化）：色值执法三层——stylelint 轨（web/stylelint.config.js color-no-hex）+ESLint 轨（web/eslint.config.mjs no-restricted-syntax hex 选择器，执法于 frontend job 的 pnpm lint）；node checks/scan_hex_colors.js 零改动转治理 job 零依赖守卫（.ts/.tsx/.css 面，挂 run_all 引擎 3b；白名单=EP 基座占位落点+生成类型目录，豁免清单=文件级枚举我方/vendored 边界） -->
<!-- 事实镜像维护：node checks/render_facts.js --write —— README 状态段/注入说明 hook 表标记块再生成（C5 货币性检查守护） -->
<!-- Stop hook 完成契约（文档维度）：会话收尾自动跑 --hook 模式；HARD_BLOCK=true 阻断档（漂移未清 exit 2 强制处理），2026-12-04 观察期零误报后翻转 -->
<!-- 远程 CI（GitHub Actions，2026-12-08 实装，ADR 003 增补一；2026-12-14 T12/T13 增双构建 job）：push/PR 触发四类检查+双构建 job——治理（run_all）/工作流自审（actionlint+zizmor）/秘密扫描（gitleaks）/依赖治理（Dependabot github-actions 生态）+ backend（mvn verify：OpenApiSpecTest 契约断言+Spotless/Checkstyle，MySQL/Redis service 容器端口同构 13306/16379）/ frontend（pnpm/setup 单步+frozen install+gen:api→typecheck/lint/build）；
     永久免费档口径：远程为红绿可见无合并阻断（个人仓无 rulesets——2026-12-26 起公开窗口中，回私承诺挂 open-facts repo-visibility），强制仍靠本地三层防线；引擎 1 已钉版本 @0.1.2 与 CI 同源；引擎 3 在 CI checks job（不装 web 依赖）自动降级 warn，本地 dist 直调全量生效 -->

## 4. 工作纪律索引
<!-- 4.1 上下文分工：团队约定→本文件+rules；团队决策→ADR(docs/decisions/)；
        个人偏好→记忆（本机，不随仓库）；一次性任务要求→对话内直接说
     4.2 SDD 流程：功能级开发必须走 specs/ 相位（见 .codebuddy/rules/sdd-workflow.md）；
        进入相位前先读根目录 constitution.md（不用 @ 导入，避免每次注入）；
        编码纪律现为 15 条准则结构（Karpathy 四原则 + agent 工作流 11 条，含 2026-12-12 新增第 11 条合并前事实性复审）
     4.2b UI 纪律：任何 UI 任务实施前先读根目录 DESIGN.md（002 FR-023 文件层防线；
        run_all 引擎 3 lint 校验该文件，零 error 为通过线）
     4.3 temp/ 纪律：脚本与中间产物放 temp/，任务收尾当场删除
     4.4 文档纪律：结构性变化（新增目录/功能）当次同步 README.md；
         渐进式规范：发现新要求→memory/pending-rules.md 暂存→判据三问分流→批量定稿（头部有流程说明）
     4.5 文档维护触发：同一错误第二次出现→提议加规则一行；约定/结构变更→当次更新受影响文档；
         季度审查删除过时内容（宪法 §文档即活工件为锚点）；
         规则/宪法变更→当次核对 .codebuddy/hooks/ 注入内容一致性（双 hook 为正文的摘录）；
         同步对象不靠枚举（2026-12-07 事故：固定四项漏了 15 个文件）→ 跑 `node checks/doc_consistency.js` 按红项修：
         C1-C13 全系列（清单见 checks/README.md——同步对象不靠枚举）
         （另：收尾两清单见 coding-discipline 第 9 条——Left undone/Decisions for you，承诺落 pending-rules 任务待办区）
     4.7 文档与事实冲突：文档与代码/ADR/登记表冲突时，以代码和 ADR 为准，并在回复中列出发现的不一致——
         不改代码迁就文档（agent 对过时指令的盲从是实证风险，arXiv 2610.30571）
     4.8 挂起态承诺："待 X 后做 Y" 不写散文，登记 memory/open-facts.md + 行内 [fact:id] 标记；
         决策落地 = 登记表改 decided → 跑 doc_consistency → C6 红出所有引用者逐个修
     4.9 提交触发（任一命中即 commit，ADR 003）：一个逻辑变更完成且检查链绿 / 改了 3+ 文件 /
         危险操作前（git checkout/stash/reset、批量脚本、依赖升级）/ 会话收尾前 / 用户要求；
         回退未提交改动会丢失 >50 行有意义工作 = 早该 commit。commit 后立即 push 当前分支；
         切换上下文前（任务/分支/会话结束）必须 push——commit 是本地的，push 才是异地备份
     4.6 指令优先级（冲突时从高到低）：constitution §Must Never > 用户当次指令 > 特性 spec >
         agent-requested 规则/SKILL > always 规则与本文件其余 > 既有代码模式 > 框架默认 -->

## 5. 编码约定（仅"与默认习惯不同"的部分）
<!-- 语言级细则下放 agent-requested 规则（frontend-web/desktop/mobile/api-contracts，frontend-web 正文仍为 React 时代口径——ADR 004 换轨后待 003 T007 重写，警示行见其头部；以本文件 §3 与基座实态为准）；此处只留全局例外，例如：提交信息格式、错误处理风格等 -->
<!-- 命名规范（结构评审后成文，2026-12-03）：
     文件/目录：kebab-case；路径一律 ASCII（中文进内容不进路径——quotepath 乱码/NFD-NFC/agent glob 跨平台风险）
     specs 功能目录：NNN-kebab-case 三位递增（000 留脚手架）；ADR：NNN-kebab，编号永不复用
     工具约定名保持既有大写：CODEBUDDY.md / README.md / CHANGELOG.md / SKILL.md
     例外：checks/ 脚本小写下划线（doc_consistency.js 已定型，含 .py 传统）
     commit 规范（Conventional Commits 折衷版，2026-12-07 定；门禁校验见 .codebuddy/hooks/commit_gate.js）：
       格式 <type>(<scope>): <中文描述>——type 英文供工具链识别，描述中文；描述 ≤50 字符、动宾结构、句末无句号
       type 词表：feat fix docs style refactor perf test build ci chore revert wip（存档点，仅特性分支——ADR 003 决策 2；main 上由门禁 deny）
       scope 词表（固定，禁自造）：gov docs checks hooks adr specs memory prd web desktop mobile api scaffolding
       原子性：一个 commit 一个逻辑变更；主题需要"+"连接两个意图即拆；按路径暂存，禁 git add -A
       body 只写"为什么"（改了什么 diff 已有），72 列换行；多行提交用 heredoc（git commit -F -），禁多个 -m
       footer：实现/推翻决策写 Refs: ADR-NNN；agent 参与的 commit 加 Co-authored-by: CodeBuddy (<model>) <codebuddy@users.noreply.github.com>
         （CodeBuddy 无自动署名机制，须靠本条保证；人类始终是 author；amend/rebase 保留已有 trailer）
       禁止：--no-verify / reset --hard / clean -f / push --force；结构/规范变更注明动机或指向 ADR/计划
     提交内容（ADR 003）：Git 只放"重建项目所需且不能被重建的东西"——源码/测试/文档/ADR/配置模板
       .env.example/依赖声明+锁文件/迁移脚本/AI 指令文件（.codebuddy/ 与本文件，CodeBuddy 官方建议提交）；
       绝不提交：密钥 .env *.pem/构建产物 dist target/依赖目录 node_modules/编译二进制/日志缓存/*.local.*
       （CODEBUDDY.local.md settings.local.json）/IDE 本地状态；>100MiB 硬拒，安装包走 Releases
     分支与 PR（ADR 003，全部走 PR）：main 只接受 PR squash 合入，禁直接 push、禁 force push、禁 main 上任何 commit（三均 commit_gate deny——main 上 commit 属第四规则，2026-12-07 加固）；
       特性分支 agent/<slug>，短命 ≤1 会话，可多个 commit（wip(scope): 存档点，合并前整理，wip 永不进 main）；
       流程：git switch -c agent/<slug> → 小 commit + push 分支（push 网络失败→node checks/github_api_push.js，见 coding-discipline 第 10 条）
       → 自审（git diff --stat origin/main...HEAD、
       先读删除行、grep 自造 skip/disable/TODO、单看规则文件改动、跑 run_all）→ gh pr create --base main
       --title "<type>(<scope>): <描述>"（= squash 后的 commit subject）→ 网页看一眼
       → 合并前事实性复审（独立证伪+主线程亲验，核记落 specs/<NNN>/review-records/PR-<N>.md，
       轻量 PR 标注简化复审——coding-discipline 第 11 条）→ gh pr merge --squash
       --delete-branch → git switch main && git pull --ff-only → 本地分支 git branch -D（squash 后祖先关系断，-d 会拒；
       先比对 git rev-parse <branch>^{tree} 与 main^{tree} 一致再删）；PR 正文按 .github/PULL_REQUEST_TEMPLATE.md -->
<!-- 行为机制：PostToolUse 改治理文件自动注入 [SYNC-DUTY]；PreToolUse 拦 git commit/push/merge（含 main 上任何 commit 的第四规则）跑文档一致性检查（HARD_BLOCK=true：漂移未清 deny 阻断，2026-12-04 翻转）+ Write|Edit 拦自改执行底（self_guard，hooks/settings.json/.git/）——义务三级落位法见 ADR 001 增补六；git 操作门禁见 ADR 003 -->

## 6. 边界与安全
<!-- 指向 .codebuddy/rules/safety.md（always）；此处只写项目特定红线 -->
