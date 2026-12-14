# 渐进式规范与任务待办登记处（pending-rules.md）

> 用途：实战中发现、尚未写入规范体系的要求与**任务待办**的登记处（双区）——防丢（发现即记）防碎（批量定稿）。任务待办区=行动类/里程碑类待办的归属地（悬空待办根治，ADR 001 增补八）。
> **三步循环**（规范区适用）：①发现→暂存区记一行（日期+要求+建议落位）②分流→按判据三问定落位，拿不准标 `[需讨论]` ③定稿→批量节奏（主线阶段节点或累积≥5 条），写入时按 CODEBUDDY §4.5 核对关联文件，定稿行移至归档区。
> **判据三问**：违反后果（红线/质量/风格）？可判定性（二元可判→考虑 deny/ask；需判断→指令层）？作用范围（全局→coding-discipline；端级→端级 agent-requested 规则；项目事实→CODEBUDDY.md）？
> 分界口诀：要 agent 每次做/禁做→规范要求（规则/宪法/CODEBUDDY）；仅记录知识供查阅→文档（docs/）。

## 任务待办区

<!-- 格式：- YYYY-MM-DD 事项 —— 责任方/触发条件 + 完成标准（完成后勾选并移归档区） -->
- [ ] 2026-12-04 下一里程碑（**2026-12-08 顺序修订**：用户拍板 scaffolding 先行——脚手架不依赖数据源，占位 USDA CC0 已定，真硬门在切片 0 schema 建模）：000-scaffolding spec 过评审门 → 切片 0 启动前数据源技术决策（触发条件=切片 0 数据模型 schema 定稿前，见下方 #3）—— 责任方：用户+agent；完成标准：000-scaffolding spec 过评审门（**2026-12-08 已过：Approved——严格审视修 4 处后用户确认，PR #19**），plan/tasks/implement 相位推进（每相位新会话）（**plan 已过评审门：Approved——PR #20/#21/#22；tasks 已过评审门：Approved——2026-12-09 用户委托 agent 严格审视（FR 8/8、SC/EC 全落位、verify 19/19 可执行）后确认；implement 相位进行中——T1 已完成（PR #27，2026-12-09：subtree vendor + 五目录杂项清理 + UPSTREAM.md/SBOM + gitleaks 白名单）、T2 已完成（2026-12-10：compose 双服务 verify 双 healthy+冒烟通过，MySQL 预建库 ruoyi-vue-pro）、T18 已完成（2026-12-11：trailer 可寻验证首查命中 1ee71f6cc4，免兜底③，进度分析会话顺带勾销）、T4 已完成（2026-12-11：官方 sql 导入 MySQL 8.4 兼容性首跑通过——表数 59=48+11、utf8mb4 字节级验证、plan 风险 8 关闭零预案触发）、T8 已完成（2026-12-11：前端工程骨架 web/ 落地——install/build/typecheck 全绿+dev 冒烟 200，版本实锁 vite 8.4.2/React 18.3.1/antd 6.7.3/ProComponents 3.1.16-1/TS 5.9.3，pnpm 走 corepack+npmmirror 通道）、T3 已完成（2026-12-12：后端首建 BUILD SUCCESS 1m41s/21 模块全绿，enforcer 3.5.0 锚 JDK 21 经 parent 链 20 模块生效，java.version 17→21，PR #37）、T5 已完成（2026-12-12：后端启动与健康检查 verify 三条全绿——health UP 31.3s/停 compose 10.8s 可读诊断/18080 端口覆盖，PR #40）、T6+T7 已完成（2026-12-12：OpenApiSpecTest 黄金文件 verify 双条全绿+断言三连绿、T7 契约断言红绿两态实录（exit 1→复原→exit 0）同会话顺跑——拉取路径实锚 /v3/api-docs/all、确定性双坑（servers 剥离+**键序规范化（复审修正：treeToValue 转 Map 真排序，初版 ORDER_MAP_ENTRIES_BY_KEYS 对 JsonNode 树惰性属机制归因失实）**）实测落地、命令定型补 -Dsurefire.failIfNoSpecifiedTests=false，PR #41）、T9+T11 已完成（2026-12-12 同会话顺跑（用户拍板，循 T6+T7 先例），PR #46——T9 gen:api 类型生成管线：openapi-typescript 7.13.0（registry 核查+维护模式登记）+check:api（--check 补全"漏 regen"断言，任务原文"typecheck 测漏 regen"机制笔误经红A 实证+用户拍板修正）+锚点 src/api/index.ts（UserProfileRespVO schema 级+loginIp 字段级双引用）+红绿三态实录；T11 前端 lint：ESLint flat（create-vite 官方 --eslint 模板形态，spec FR-004 锚 ESLint 不随 Oxlint 默认化）+Prettier 红绿双层实录+pnpm 供应链策略插曲处置（eslint ~10.16.0+overrides eslint-scope 9.1.2，pnpm-workspace.yaml 豁免痕迹不入库）；另 PR #47 轻量小任务启用 noUncheckedIndexedAccess（原"切片 0 再议"经三路一手信源推翻））））；T12+T13+T14 已完成（2026-12-14 PR #53：CI 双 job 首跑零迭代绿[backend 端口同构 6m47s/frontend pnpm/setup 39s]+T14 契约破坏 CI 红绿两态实录，FR-007 收口）；下一动作 T15（治理回填，implement 收尾）/T17/T16/T19（审计遗留均已解锁——每任务新会话），数据源技术决策回填规划文档 §7
- [ ] 2026-12-04 小程序扫码看报告功能点级方案 —— 责任方：用户+agent（含法务确认）；触发条件：切片 3 设计时；完成标准：鉴权方案（手机号归属校验+短时 token，可选人脸核身）、医疗类目资质路径（机构主体或合作医院持证）、独立同意文案、访问审计设计定稿，回填 docs/prd.md §7-2
- [ ] 2026-12-04 营养数据源技术决策 —— 责任方：用户+agent；触发条件：切片 0 数据模型 schema 定稿前（不可拖到配餐/食谱模块——建模直接依赖数据源字段结构）；完成标准：确定开发期占位数据（USDA CC0 或自录，公众平台数据"不得商用"不进开发环境）+ 目标数据源（第 6 版/2002 版/NutriData）字段结构与成分表 6 位编码/可食部/营养素项集的映射关系，结论回填 docs/research/nutrition-system-planning.md §7 —— **2026-12-08 进展**：占位数据已拍板 USDA CC0（FoodData Central，零授权风险）；目标数据源待对比调研报告（字段结构+授权+成本）后定；**2026-12-09 拍板**：暂缓提前启动（用户决定专注 000-scaffolding 推进，注意力不分散），触发点维持切片 0 数据模型 schema 定稿前
- [ ] 2026-12-04 小程序双端扩展架构讨论 —— 责任方：用户+agent；触发条件：支付宝端需求量大或小程序功能丰富时（用户 2026-12-04 明示）；完成标准：详细讨论小程序架构选择（维持原生双写 vs 迁 Taro 一套多端）+支付宝合规路径（医疗服务平台邀约制/增值电信许可证）+迁 Taro 的重构成本评估，结论更新 ADR 002 决策 7 与 PRD FR-08-05
- [ ] 2026-12-04 体成分程序厂商接口形态确认 —— 责任方：用户（向厂商确认）+agent（方案设计）；触发条件：切片 1（通用核心闭环）前或首个体成分仪对接需求时；完成标准：确认接口形态（REST API/SDK dll/数据库/OEM 嵌入；"连接打开其界面进行控制"的可行性取决于厂商开放度），确定集成方案（含 .dll-only 情形的小型 C# 适配垫片），结论回填 docs/prd.md FR-14-03 与 ADR 002 后果⑤
- [ ] 2026-12-04 端级规则正文填充+hooks 实装（**2026-12-08 触发条件拆分**：壳不进 000 随切片 3——frontend-web 正文填充+CODEBUDDY §3 构建命令回填 = 000 实建时触发；desktop/mobile 正文填充 = 切片 3 触发；**2026-12-09 审计口径修正**：PreToolUse/Stop 生产级 hook 已实装在跑（commit_gate 2026-12-07 / self_guard 2026-12-07 / Stop doc_consistency 2026-12-04），本条目剩余实际范围=frontend-web 正文+§3 回填（000 tasks T15 承接）+desktop/mobile（切片 3），原"hook 实装"表述过时作废）—— 责任方：agent；完成标准：frontend-web 规则正文以真实命令/真实代码模式填充（防幽灵命令，T15 承接）；desktop/mobile 正文填充（切片 3）
- [ ] 2026-12-04 营养数据商用授权谈判 —— 责任方：用户（商务主导）+agent（资料支持）；触发条件：产品可演示（切片 1 完成）或首个潜在客户出现（谈判需要筹码，过早谈周期长、条件差）；完成标准：授权路径落地或确认 USDA CC0 兜底为正式方案，结论回填规划文档 §7 并更新 PRD FR-06-01 数据来源表述
- [ ] 2026-12-09 治理检查机器化（暂存区批量定稿分流——判据三问已填：质量级/机械可判/全局；实装节奏与 EARS lint 同款"有校准对象再实装"）—— ①计数类事实机器化：准则计数/规则与 hook 条目数/ADR 清单/枚举清单与实态双向比对进 C3 或 render_facts 模板扩充（重点修第四形态"生成器模板内静态散文"——**2026-12-12 审计注记：去相位化已落 render_facts 模板（12-09，改指 specs/README 活状态行+[fact:id]）；剩余=相位状态入结构化数据源（specs/*/spec.md Status 头扫描）+计数类双向比对**；本轮 12-12 审计 P1 实证：context-injection:74 准则计数 10→11 漂移、specs/README 状态行"日期对内容错"——两者均为 C4b/C7 盲区）—— 责任方：agent；触发条件：000-scaffolding implement 收尾后与 EARS lint 一并排期；完成标准：①红绿验证（有意制造漂移 → 报红 → 复原 → 绿）。**②C4 日期滞后启发式已实装销项（2026-12-12，PR #39）**：C4b 入 doc_consistency（last_reviewed < 最后内容提交日 committer date → warn，凌晨口径=+08 墙钟 08:00 前合入算前一日——用户拍板；未来日期侧同装；范围=活文档集+specs 三件套；红绿验证四组八态实录于 CHANGELOG 2026-12-12 条目）；同批实装 C7 目录地图反向比对（第五轮审计反向盲区收口，warn 观察期）
- [ ] 2026-12-08 芋道上游 advisory watch —— 责任方：agent（提示）+用户（拍板是否拉取）；触发条件：芋道月度发版（GitHub Releases 已知节奏，含 v2026.12 及后续）时人工对照 release notes 中的安全相关修复；完成标准：每次发版对照一次，若含范围内安全修复 → `git subtree pull` 拉取审读（specs/000-scaffolding/plan.md 方案 A 上游通道）或自修，处置结论记 memory/decisions.md 一行；此项为长期循环待办，不勾选销项

## 暂存区

<!-- 格式：- YYYY-MM-DD 要求描述 —— 建议落位：xxx -->
- 2026-12-08 EARS lint 机器验证（spec 验收标准正则检查：六句型定式命中/一行一"系统应"/响应可测性——数字/时限/状态码锚点/句型多样性 ≥2，进 doc_consistency C 系列或独立 check）—— 建议落位：checks/；触发条件：000-scaffolding implement 完成（有第一个真实 spec 产物可校准）或第二个 spec 出现时；判据三问待填（违反后果=质量级；可判定性=正则可判；范围=全局 specs）
- 2026-12-12 语义级破坏性变更门禁（oasdiff/openapi-diff 类工具：比对 OpenAPI 契约新旧版，breaking/dangerous/safe 分类，`--fail-on-incompatible` CI 门禁）—— 建议落位：checks/ 或 CI workflow（T12 backend job）；触发条件：切片 1 首个业务 API 出现时评估（000 相位零业务 API 无消费方可破坏，YAGNI 不提前引入——T6 调研结论：字节 diff 检测"代码与 spec 同步"，语义 diff 检测"变更是否破坏消费方"，互补维度，三独立信源一致：autotomy.dev/apifox/technicalqa）；判据三问已填（违反后果=质量级；可判定性=工具 exit code 可判；范围=CI 层）
- 2026-12-03 doc-map 代码级触发映射（源码 glob→治理文档映射，PR 改码未触文档时提醒）—— 建议落位：checks/ 脚本+配置；**触发条件已满足（2026-12-12 审计注记：server/ 12-09、web/ 12-11 落地，自建源码已存在）**，与 EARS lint 一并待 000 implement 收尾排期（T15 触碰治理层时批量定稿分流：转任务待办区挂 T12/T15 或按 YAGNI 销项）
- 2026-12-03 agentsmd/ctxtruth 深度引入重评估（manifest/命令校验强项）—— 建议落位：run_all 引擎 1 升级；**触发条件已满足（2026-12-12 审计注记：web/package.json 12-11 落地）**，待 000 implement 收尾与 doc-map/EARS lint 一并排期评估（走依赖人审，npx 升级为锁定 devDependency）；若届时引擎 1 无升级需求按 YAGNI 销项

## 需讨论区

<!-- 跨类别/需要用户拍板的：- YYYY-MM-DD 要求描述 —— 疑问点 -->
（空）
<!-- 2026-12-08 commit_gate 链式误判条目已闭环：用户拍板选项 b（根治修复），effectiveBranch 落地 + 探针 26 例全绿（decisions.md 2026-12-08 条、pitfalls 补丁四防条）——归档记录 -->

## 已定稿归档区

<!-- 格式：- YYYY-MM-DD 要求 → 落位 —— commit 短哈希 -->
- [x] 2026-12-09 批量定稿（5 条达阈值：≥5 与主线阶段节点双命中）→ 分流两条转任务待办区排期（计数类事实机器化——三批实证 12-07/08/09，第四形态盲区已当场根治一处 render_facts 模板行，剩余 C3 扩展待实装；C4 日期滞后启发式——再现实证 3 处，实装前需裁决"凌晨提交算前一日"口径）、三条留观（EARS lint/doc-map/agentsmd 重评估，触发条件内写在条目）；定稿依据=业界规范做法调研（否决式自检/分层归位/触发式引入 YAGNI）—— 本 PR
- [x] 2026-12-07 GIT_ENFORCE 翻 deny + 崩溃安全 catch 可观测 + COMMIT_RE 补 wip（三项绑定同一 PR）—— 落位 .codebuddy/hooks/commit_gate.js（PR #6）：观察期经 PR #1-#5 零误报翻 deny；红绿 RED 17 例 flip 用例先行记录 → GREEN 49/49 全绿（三条 deny 分支可达、链式/-c/+refspec/heredoc/API 脚本/混合 force 全穿透、合规 push 放行、真实主题 13/13、崩溃注入 exit 0 放行+stderr 诊断含堆栈、漂移注入 deny+复原放行、逐例断言 stderr 无 [commit_gate] ERROR）；catch 诊断含 e.stack 保留放行语义；wip 特性分支放行、main 上 wip 规则首次可达（死条文修复）；ADR 003/CODEBUDDY §5/CHANGELOG/decisions 已同步 —— PR #6
- [x] 2026-12-07 破坏性 git 操作前三步纪律 → 落位 coding-discipline 已知陷阱一行（判据三问已填：数据丢失属质量/红线级、操作前三步二元可判、全局范围）—— PR #6
- [x] 2026-12-07 Edit 自保护改走 PreToolUse hook —— 落位 .codebuddy/hooks/self_guard.js（PR #7）—— 完成标准全部满足且超额：hook 落地红绿 22/22（保护集 10 形态 deny/例外业务放行/边界放行/崩溃注入可观测）；**范围偏差（已如实记录）**：原条目写"改 .codebuddy/** 被 deny"，实装收窄为 hooks/+settings.json+.git/（rules/skills 放行——治理演进高频路径，SYNC-DUTY+commit 门禁链已覆盖，全目录 deny 卡死治理演进，判据"防绕过"只对执行底成立）；**生效验证超出预期**：无需新会话——settings.json _comment 更新被刚注册的 hook 当场拦截（PreToolUse Write|Edit 会话中途注册即生效，官方 FAQ"需新会话"口径被推翻，与 PostToolUse 实证同型）；结论已回填 ADR 001 增补三"实装回填"行；settings.json 既有 Edit(.codebuddy/**) deny 行保留作 IDE 层双保险，_comment 文字更新走补丁流程（temp/patch_settings_comment.md）由用户确认
- [x] 2026-12-07 Git Data API 后备推送脚本化 —— 落位 checks/github_api_push.js（PR #5）—— 满足完成标准全部条款：-f 撞 32K 上限改 --input、force=false 确认 ff、与第 10 条关系（API 通道非 git 包装，门禁另识别）、红绿（E2E 双验 + 门禁 38/38）。触发条件达成当日（github.com 连续冷 20 分钟+，预热三轮超时）即实施
- [x] 2026-12-03 HARD_BLOCK 翻转：Stop/commit 门禁进阻断档（含 commit_gate 开关读取源回归修复）—— 观察期零误报收束，置 true 并 commit —— 本 commit
- [x] 2026-12-04 ADR 002 技术栈拍板 → docs/decisions/002-tech-stack.md 落盘（芋道 Java+MySQL / React+antd 6 / Electron / 原生小程序 / OpenAPI 契约同步 / 双工程结构；同步引擎自研简化版细节留 000-scaffolding spec）+ constitution v1.1.0 Tech Stack 填充、LAST_AMENDED_DATE 更新 —— 本 commit（12-04 成果批）
- 2026-12-07 AI 贡献标注政策定稿（原需讨论区条目）：agent 参与的 commit 加 Co-authored-by: CodeBuddy (<model>) <codebuddy@users.noreply.github.com>，人类始终 author —— 业界共识（Claude Code/Codex/Copilot 均默认 trailer；shaka-packager/ScubaGear 明文要求），CodeBuddy 无自动机制故靠 CODEBUDDY §5 规则保证；邮箱为自定 noreply（官方未公布），不关联任何账号 → CODEBUDDY §5 commit 规范 —— 本 commit
- 2026-12-03 不确定时先检索后提问（含先问后动、成熟优先语义）→ coding-discipline 补充准则第 8 条 —— 3bd0b30
- 2026-12-04 npx 终端网络验证完成：agent 沙箱内 node checks/run_all.js 实跑——引擎 1 agentsmd-lint v0.1.2 正常输出（评分 75/B，无降级警告，网络可用）→ 结论已回填 ADR 001 增补七"已知局限" —— 本地实测（未 commit）
- 2026-12-04 新会话验证三件事完成：①SYNC-DUTY 注入多次实证 ②commit 门禁磁盘探针终判（PreToolUse 已接线，stderr 不可见属官方语义）③SessionStart 治理待办行实测输出正确 → 结论回填 docs/context-injection.md §八.1 —— 本地实测（未 commit）
- 2026-12-04 PreToolUse 门禁接线终判完成（磁盘探针法）：pretool_probe.log 4 条 matcher-hit 证实事件每次 Bash 调用真实送达，"未触发"结论推翻；根因=exit 1 的 stderr 按官方退出码语义不传给模型（观察期警告仅 IDE 侧可见），门禁检查链真实在跑，HARD_BLOCK=true 后 stdout JSON deny 对模型可见 → 结论回填注入说明 §八.1 + ADR 001 增补七已知局限 + pitfalls 实证补记 —— 本地实测（未 commit）
