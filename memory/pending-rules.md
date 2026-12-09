# 渐进式规范与任务待办登记处（pending-rules.md）

> 用途：实战中发现、尚未写入规范体系的要求与**任务待办**的登记处（双区）——防丢（发现即记）防碎（批量定稿）。任务待办区=行动类/里程碑类待办的归属地（悬空待办根治，ADR 001 增补八）。
> **三步循环**（规范区适用）：①发现→暂存区记一行（日期+要求+建议落位）②分流→按判据三问定落位，拿不准标 `[需讨论]` ③定稿→批量节奏（主线阶段节点或累积≥5 条），写入时按 CODEBUDDY §4.5 核对关联文件，定稿行移至归档区。
> **判据三问**：违反后果（红线/质量/风格）？可判定性（二元可判→考虑 deny/ask；需判断→指令层）？作用范围（全局→coding-discipline；端级→端级 agent-requested 规则；项目事实→CODEBUDDY.md）？
> 分界口诀：要 agent 每次做/禁做→规范要求（规则/宪法/CODEBUDDY）；仅记录知识供查阅→文档（docs/）。

## 任务待办区

<!-- 格式：- YYYY-MM-DD 事项 —— 责任方/触发条件 + 完成标准（完成后勾选并移归档区） -->
- [ ] 2026-12-04 下一里程碑（**2026-12-08 顺序修订**：用户拍板 scaffolding 先行——脚手架不依赖数据源，占位 USDA CC0 已定，真硬门在切片 0 schema 建模）：000-scaffolding spec 过评审门 → 切片 0 启动前数据源技术决策（触发条件=切片 0 数据模型 schema 定稿前，见下方 #3）—— 责任方：用户+agent；完成标准：000-scaffolding spec 过评审门（**2026-12-08 已过：Approved——严格审视修 4 处后用户确认，PR #19**），plan/tasks/implement 相位推进（每相位新会话）（**plan 已过评审门：Approved——PR #20 深度调研修订 / #21 审计修复 P1×4+P2×6 / #22 P3C 承载拍板，2026-12-08/09；下一节点= tasks 相位**），数据源技术决策回填规划文档 §7
- [ ] 2026-12-04 小程序扫码看报告功能点级方案 —— 责任方：用户+agent（含法务确认）；触发条件：切片 3 设计时；完成标准：鉴权方案（手机号归属校验+短时 token，可选人脸核身）、医疗类目资质路径（机构主体或合作医院持证）、独立同意文案、访问审计设计定稿，回填 docs/prd.md §7-2
- [ ] 2026-12-04 营养数据源技术决策 —— 责任方：用户+agent；触发条件：切片 0 数据模型 schema 定稿前（不可拖到配餐/食谱模块——建模直接依赖数据源字段结构）；完成标准：确定开发期占位数据（USDA CC0 或自录，公众平台数据"不得商用"不进开发环境）+ 目标数据源（第 6 版/2002 版/NutriData）字段结构与成分表 6 位编码/可食部/营养素项集的映射关系，结论回填 docs/research/nutrition-system-planning.md §7 —— **2026-12-08 进展**：占位数据已拍板 USDA CC0（FoodData Central，零授权风险）；目标数据源待对比调研报告（字段结构+授权+成本）后定
- [ ] 2026-12-04 小程序双端扩展架构讨论 —— 责任方：用户+agent；触发条件：支付宝端需求量大或小程序功能丰富时（用户 2026-12-04 明示）；完成标准：详细讨论小程序架构选择（维持原生双写 vs 迁 Taro 一套多端）+支付宝合规路径（医疗服务平台邀约制/增值电信许可证）+迁 Taro 的重构成本评估，结论更新 ADR 002 决策 7 与 PRD FR-08-05
- [ ] 2026-12-04 体成分程序厂商接口形态确认 —— 责任方：用户（向厂商确认）+agent（方案设计）；触发条件：切片 1（通用核心闭环）前或首个体成分仪对接需求时；完成标准：确认接口形态（REST API/SDK dll/数据库/OEM 嵌入；"连接打开其界面进行控制"的可行性取决于厂商开放度），确定集成方案（含 .dll-only 情形的小型 C# 适配垫片），结论回填 docs/prd.md FR-14-03 与 ADR 002 后果⑤
- [ ] 2026-12-04 端级规则正文填充+hooks 实装（**2026-12-08 触发条件拆分**：壳不进 000 随切片 3——frontend-web 正文填充+CODEBUDDY §3 构建命令回填+PreToolUse/Stop 生产级 hook 代码维度 = 000 实建时触发；desktop/mobile 正文填充 = 切片 3 触发）—— 责任方：agent；完成标准：三规则正文以真实命令/真实代码模式填充（防幽灵命令）；PreToolUse/Stop 生产级 hook 实装；CODEBUDDY §3 构建命令回填
- [ ] 2026-12-04 营养数据商用授权谈判 —— 责任方：用户（商务主导）+agent（资料支持）；触发条件：产品可演示（切片 1 完成）或首个潜在客户出现（谈判需要筹码，过早谈周期长、条件差）；完成标准：授权路径落地或确认 USDA CC0 兜底为正式方案，结论回填规划文档 §7 并更新 PRD FR-06-01 数据来源表述
- [ ] 2026-12-08 芋道上游 advisory watch —— 责任方：agent（提示）+用户（拍板是否拉取）；触发条件：芋道月度发版（GitHub Releases 已知节奏，含 v2026.12 及后续）时人工对照 release notes 中的安全相关修复；完成标准：每次发版对照一次，若含范围内安全修复 → `git subtree pull` 拉取审读（specs/000-scaffolding/plan.md 方案 A 上游通道）或自修，处置结论记 memory/decisions.md 一行；此项为长期循环待办，不勾选销项

## 暂存区

<!-- 格式：- YYYY-MM-DD 要求描述 —— 建议落位：xxx -->
- 2026-12-08 EARS lint 机器验证（spec 验收标准正则检查：六句型定式命中/一行一"系统应"/响应可测性——数字/时限/状态码锚点/句型多样性 ≥2，进 doc_consistency C 系列或独立 check）—— 建议落位：checks/；触发条件：000-scaffolding implement 完成（有第一个真实 spec 产物可校准）或第二个 spec 出现时；判据三问待填（违反后果=质量级；可判定性=正则可判；范围=全局 specs）
- 2026-12-07 计数类事实机器化（准则计数/规则与 hook 条目数/ADR 现有清单/枚举清单与实态双向比对，进 C3 或 render_facts 模板扩充）—— 建议落位：checks/doc_consistency.js C3 扩展；来源 PR #8 语义漂移清理（12 处中 6 处为 PR #7 周边行同步遗漏，C4/C5 均无锚点抓不到）；触发条件：下次触碰 doc_consistency 或该类漂移再现时；判据三问待填（违反后果=质量级；可判定性=多数可二元判但枚举类需判断；范围=全局）；**2026-12-08 再现实证**：规划文档 §7 待决项 6 过时（AI 标注政策 12-07 定稿归档但表行未跟、需讨论区已清空、PR 流程已实装 9 个 PR——三重过时）——"决策落地后引用者未传播"同类，定稿时纳入"决策落点引用者回填"范围；**2026-12-08 第二批再现实证（时新性审计）**：5 处 last_reviewed 落后于 git 最后提交日期（C4 只查存在+90 天，不比对标记≥提交日期——A 类盲区）+ 1 处 open 事实引用者行内细节过时（context-injection "待启动/前置数据源"三重过时，C6 只查悬空词形态抓不到）+ 3 处计数漂移（"25 个活文档"实为 24——手写计数天然漂移）——建议新增 C4 启发式 warn（last_reviewed < 最后 commit 日期 → 提示复核），本轮修复已用"去数字+去枚举化"根治手写计数与固定清单两形态；**2026-12-09 第三批再现实证（相位断链整批复发）**：plan 相位三连 PR（#20-22）只改 specs/ 与 decisions.md，外围 5 类引用者零同步（specs/README 状态行/README GOV-FACTS/pending-rules 待办 #1/context-injection §十/ADR 002 待办行）——**第四形态实证：生成器模板内静态散文**（render_facts.js "待定"行无数据源硬编码相位链，C5 校验"README 与模板一致"恒绿但模板本身过时——事实镜像盲区在生成器内部复发）；修法方向=相位状态入结构化数据源（specs/*/spec.md Status 头扫描）或去相位化改挂 [fact:scaffolding-000] 引用
- 2026-12-03 C4 日期滞后启发式（last_reviewed < git 最后 commit 日期 → warn；上次 12-08 审计发现 5 处 A 类盲区）—— 建议落位：checks/doc_consistency.js C4 扩展；触发条件：该类漂移再现时；**2026-12-09 再现实证**：3 处（spec.md/plan.md 标 12-08 实为 12-09 提交 b746352——跨零点边缘，需在启发式中裁决"凌晨提交算前一日"口径；ecosystem-index 标 12-07 实为 12-08 提交 308c369；sdd-workflow 标 12-07 实为 12-08 提交 214819f——**且 #17 CHANGELOG 声称已对齐 5 处日期但该文件实际未碰，修复清单与 diff 不符的实证**）
- 2026-12-03 doc-map 代码级触发映射（源码 glob→治理文档映射，PR 改码未触文档时提醒）—— 建议落位：checks/ 脚本+配置；触发条件：ADR 002 技术栈落地（有源码 glob 可映射）
- 2026-12-03 agentsmd/ctxtruth 深度引入重评估（manifest/命令校验强项）—— 建议落位：run_all 引擎 1 升级；触发条件：package.json/pyproject 落地（走依赖人审，npx 升级为锁定 devDependency）

## 需讨论区

<!-- 跨类别/需要用户拍板的：- YYYY-MM-DD 要求描述 —— 疑问点 -->
（空）
<!-- 2026-12-08 commit_gate 链式误判条目已闭环：用户拍板选项 b（根治修复），effectiveBranch 落地 + 探针 26 例全绿（decisions.md 2026-12-08 条、pitfalls 补丁四防条）——归档记录 -->

## 已定稿归档区

<!-- 格式：- YYYY-MM-DD 要求 → 落位 —— commit 短哈希 -->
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
