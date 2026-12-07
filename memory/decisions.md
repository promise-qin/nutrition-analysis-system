# 决策流水（decisions.md）

> 轻量决策日志：一句话决策 + 理由 + 指向（ADR/spec/commit）。
> 分工：正式架构决策（选型/结构、需对比与结论）→ docs/decisions/ 的 ADR；本文件只记不值得开 ADR 的小决策与 ADR 的一行索引。
> 格式：`- YYYY-MM-DD 决策 —— 理由（→ ADR-NNN / spec-NNN / commit）`

- 2026-12-03 中文文件名改 ASCII + 命名规范成文 —— quotepath 乱码/NFD-NFC/agent glob 跨平台风险，业界共识"中文进内容不进路径"（→ 结构评审 commit 132e38b）
- 2026-12-03 引入 .gitattributes/.editorconfig —— commit 实测每文件 10 行 LF/CRLF warning，行尾治理需仓库级配置（→ 132e38b；本行曾因示例注释清理误删，核查补回）
- 2026-12-03 建生态资源索引（ecosystem-index，每条带结论+口径日期）+ SDD contracts 模板 —— 纯链接堆是 awesome 品类死因，带结论清单+ C4 兜底；contracts 为"契约先行"MUST 配套（→ 生态对照 commit）
- 2026-12-03 双引擎检查链（agentsmd-lint 基座+自研完善）+ 事实镜像生成化（C5） —— 用户拍板"完整引入成熟工具再自研完善"；四次过时根因=事实镜像写成散文（→ 防过时根治 commit，ADR 001 增补七）
- 2026-12-03 悬空待办根治：引入 session-close skill（handoff 五节格式本地化）+ pending-rules 双区化 + 收尾两清单第 9 条 —— 三层根因：登记处职能缺口/信号漏落点/对话传达错觉（→ 本 commit，ADR 001 增补八）
- 2026-12-03 IDE 项目记忆使用判据：已仓库化→不存记忆；使命完成→删 —— 防膨胀由判据治不由弃用治；记忆保留三职能（本机环境事实/个人偏好协作反馈/工具故障应急通道）（→ 本 commit）
- 2026-12-04 测试条目 —— 验证决策流水追加流程（→ 无）
- 2026-12-04 HARD_BLOCK 翻转 true（Stop exit 2 / commit deny JSON 阻断档）—— 观察期零误报收束；随翻修复 commit_gate 开关读取源回归 + render_facts 模板"观察期"硬编码（→ 本 commit，ADR 001 增补六修正）
- 2026-12-04 产品方向：先 B 后 C、四类 B 端机构全覆盖、8 项能力域全纳入、桌面离线全功能、Web/桌面一致、手机端待调研 —— 需求因果链已成型，规划文档 + 因果链摘要分层（→ docs/research/nutrition-system-planning.md、CODEBUDDY §1、constitution Identity v1.0.1）
- 2026-12-04 需求收敛：能力域 18→11（调研补全仅留筛查与 GLIM 诊断 / 系统集成 / 合规与数据安全，其余 7 项删除）；手机端定位拍板（浏览器响应式 Web 全功能 + 微信小程序扫码看报告，扩展范围待议）—— 同批修订规划文档/CODEBUDDY/constitution（v1.0.2），手机端待办闭环（→ docs/research/nutrition-system-planning.md §2.2/§7）
- 2026-12-04 PRD v0.1 落位 docs/prd.md：第二轮调研（SaaS 运营/咨询/健身/国际产品/小程序合规五主题）+ 四项拍板（SaaS 首期=租户+机构后台、P0-P3 分级、功能点带机构标记、小程序方案留待决项）—— 11 能力域展开为功能模块→功能点，来源逐条可追溯（→ docs/prd.md）
- 2026-12-04 PRD 审查拍板（v0.2）：A 类四项机构运营功能（预约排期/结构化咨询记录/服务运营互动层/档案迁移导入）后置入待决项 8；B 类小缺口（补充剂/备份灾备/通知中心/审批流）不补；宣教维持纯删除；FR 编号+术语对齐 glossary+NFR 占位落地（→ docs/prd.md v0.2、memory/glossary.md）
- 2026-12-04 PRD v0.3：对照需求方功能参数 docx 拍板——12+1 功能点全纳入（配餐实时分析 P0 等）；内容库数量为目标值不进验收（待决 9）；宣教恢复 P2 功能点（推翻 v0.2 删除拍板——需求方文档效力）；补充剂/药物/血压档案字段与复核流程后置（待决 10）（→ docs/prd.md v0.3）
- 2026-12-04 PRD v0.4：自定义与模板化拍板——"最大化可配置"入 §2 产品原则+11 对象清单（渐进补充）；模板三层作用域（个人/机构/平台预置，预置可复制不可改原件、跨机构不共享）；新增 FR-04-16 配餐模板库/FR-04-17 目标模板/FR-01-16 档案字段自定义，FR-05-05/06-07 修订（→ docs/prd.md v0.4、memory/glossary.md 模板条目）
- 2026-12-04 PRD 定稿 1.0：v0.4 四轮迭代（初稿/审查/需求方对照/自定义模板化）后冻结；变更管理口径入 §1（新需求四路分流：暂存/升版/specs/ADR）；下一步为切片 0 前置决策（营养数据授权+ADR 002）（→ docs/prd.md 1.0）
- 2026-12-04 营养数据待办拆分：技术层（数据源技术决策，切片 0 schema 定稿前不可拖——建模直接依赖字段结构）与商务层（授权谈判，产品可演示或首客户时再谈——谈判需要筹码）分离；纠正"等到食谱模块再讨论"的锚点错位（食谱管理 P1 晚于切片 0/1，拖后返工口径底座）（→ memory/pending-rules.md 两行拆分）
- 2026-12-04 ADR 002 落盘（两次反转全量决策链）：TS 全栈推荐（类型贯通）→ 用户终选芋道 Java 基座+MySQL（开箱多租户省 2-4 周）→ 前端 React+antd 6 终选（AntD 仅 React 官方线存活，ant-design-vue 停滞实证）→ Java+React 组合验证成立（Amazon/京东/SpringBlade 实证）。Electron/原生小程序/境内云 Docker/双工程 OpenAPI 串联。风险全量入 ADR：MySQL 软隔离五条缓解纪律、类型同步三坑预防、适配层五类风险、TS 方案回退路径存档（→ docs/decisions/002-tech-stack.md、constitution v1.1.0）
- 2026-12-04 小程序双端拍板：原生微信+可移植设计约束（平台 API adapter 层/双端共用账号与报告后端——美年双端模式）；支付宝暂不做（触发=需求量大或功能丰富时，届时讨论原生双写 vs 迁 Taro）；支付宝"医疗服务平台"邀约制合规事实预录（→ ADR 002 决策 7 补录、memory/pending-rules.md 待办）
- 2026-12-07 Edit(.codebuddy/**) 自保护改走 PreToolUse hook：settings.json permissions.deny 两次实测未拦截；官方文档核实 IDE 5.0 权限控制在安全中心、hooks 明确支持 PreToolUse matcher Write|Edit + permissionDecision deny——"向平台反馈"待办口径改为"落地 hook 并红绿验证"（→ ADR 001 增补三"现状"行、memory/pending-rules.md 2026-12-07 行）
- 2026-12-07 提交规范定稿：Conventional Commits 折衷版（type 英文+描述中文 ≤50 字符，固定 scope 词表 13 个，原子性/heredoc/禁 add -A），AI 标注 Co-authored-by: CodeBuddy (<model>) 自定 noreply 邮箱 —— 门禁挂 commit 触发点，无提交规范则门禁空谈；CodeBuddy 无自动署名（官方核实）故规则层保证；commit_gate 加消息校验观察期 warn（→ CODEBUDDY §5、.codebuddy/hooks/commit_gate.js、pending-rules 需讨论区条目归档）
- 2026-12-07 GitHub 远程建立：promise-qin/nutrition-analysis-system（私有），HTTPS + GCM 认证（本机 GCM 2.7.3 就位，不装 gh/不生成 SSH 密钥——最短路径）；首推 29 commit 全量上云，origin/main 与本地一致 —— 单盘零备份风险解除；24 个旧 commit 作者保持 qiziyao@local（重写不可逆，私有仓库无收益）（→ README 远程行）
- 2026-12-07 挂起态承诺根治：ADR 002 后 15 处"待技术栈"在 C1-C5 全绿下漏网——根因是四分法缺"挂起态承诺"类（事件→批量失效），SYNC-DUTY/§4.5 固定枚举同漏；决策：open-facts 登记表 + [fact:id] 标记 + C6 检查、C4 扩全部活文档缺日期即 error、SYNC-DUTY 去枚举化、§4.7 冲突护栏；实战 16 处"待 000-scaffolding"已标记（→ ADR 001 增补九）
- 2026-12-07 提交与推送规范（ADR 003）：三轮检索【官方 GitHub/Anthropic/Google/npm/CodeBuddy】——提交内容判据（重建所需且不可重建；.codebuddy/ 提交、*.local.* 不提交；锁文件必提交）、提交触发清单（commit 是 agent 的 undo）、全部走 PR + squash only（用户选，比我建议的风险分级更严——规则越简单越不被判断稀释）、commit_gate 扩为 git 操作门禁（force push main 恒 deny）；约束 GitHub Free 私有仓无分支保护，强制性靠 agent 侧（→ docs/decisions/003-commit-push-workflow.md、CODEBUDDY §4.9/§5）
- 2026-12-07 commit-msg 门禁翻 deny（`MSG_ENFORCE=true`）：观察期 8 commit 零不合规；`GIT_ENFORCE` 不同步翻——引入晚、样本仅一次 PR 流程，按零误报后翻转节奏再观察一周期。PR #1 首次 squash 实证 `-d` 拒删，流程补 `-D`+tree 哈希校验（→ .codebuddy/hooks/commit_gate.js、ADR 003、pitfalls）
- 2026-12-07 读取循环入已知陷阱：意图写、实发读的死循环同会话两次发作（~40 次 / 3 次，均有对话内自述为证），规则触发条件"同一错误第二次犯"已满足——coding-discipline 已知陷阱记一行（行为级高频提醒），完整根因分析与规避法进 pitfalls；机械可判的终止条件"同一位置读到第 2 次即停"优先于依赖自觉（→ .codebuddy/rules/coding-discipline.md、memory/pitfalls.md）。**修正**：commit `25d9c82` 的消息与本行初稿写"三次（~40/3/2）"，第三次系事后分析表格中自标"隐含"、证据为空的推断，非观察——档案只记可证实的两次
- 2026-12-07 commit-msg 门禁补"句末无句号"校验：PR #2 合并前独立红绿复核发现 `COMMIT_RE` 自引入起未实现规范该项（只校 type/scope/长度），原"红绿 5 例确认"未覆盖——属"规范写了、门禁没实现、探针没测到"三重失效。正则末尾加 `[^\s.。,，;；:：!！?？]`；全部 12 个真实规范格式主题回归放行，8 类句末标点 deny。未扩大规则，仅让实现追上 CODEBUDDY §5 既有条文（→ .codebuddy/hooks/commit_gate.js、pitfalls）
- 2026-12-07 git 推送不稳定根治为"预热法"：VPN 关闭后对照实测定根因——沙箱 LiteSandbox 代理 → 系统代理 → GitHub 这条链路上，`api.github.com` 稳定而 `github.com` **阵发不可用**（20 次连续观测：可用性窗口阵发出现，单次 401 后下一请求约半数失败，冷窗口可持续 3 分钟以上；连续 2 次 401 后下一请求 14/14 成功）；用户确认以后默认不开 VPN、只解决 agent 侧。决策：`checks/github_warmup.sh` **连续 2 次通才 exit 0、只预热不内调 git**（内调即开绕过门禁通道），git 命令由 agent 直接发出；coding-discipline 第 10 条落 always。**两次错误结论已纠正**：早期"上游不稳定重试即可"（含 VPN 开启期的混合样本）、中期"确定性冷启动预热后稳定"（6 次探测样本不足）——后者在端到端验证时暴露（预热 401 后紧跟 push 仍 502），改为连续 2 次策略后 push 一次成功（→ checks/github_warmup.sh、coding-discipline 第 10 条、pitfalls）
- 2026-12-07 commit_gate 堵链式与 `-c` 包装缺口：设计预热方案时实测 `x && git push` / `bash -c "git push"` 在 main 上 ALLOW——`[^;&|]*` 不跨 `&`/`|`，`stripQuoted` 吞掉 `-c` 内容。修法为引号感知分片 + `-c` 一层展开，检测与解析均用片段；红绿 26 例 + 回归零退化。任意 `.sh` 包装无法静态看穿，记为已知局限靠规则层禁止。push main 仍为观察期 warn（`GIT_ENFORCE=false`），翻 deny 另见 pending-rules（→ .codebuddy/hooks/commit_gate.js、pitfalls）
- 2026-12-07 commit_gate 合并前独立复核再堵 4 缺口：按 ADR 003 决策 4 表格逐条 × 多形态枚举（54→82 例）发现——`+refspec` force push 绕过恒 deny（`isForce` 只认 flag）、`push origin HEAD` 解析为字面 HEAD 漏判、`-c` 内嵌套转义引号的 commit-msg 未校验、`commit && push` 被 push 分支 exit 短路。修法：`pushTarget` 重写（识别 `+`/`HEAD`/多 refspec，返回 isForce）、`shDashCInner`/`extractSubject` 支持转义引号、commit-msg 校验前移至 push/merge 分支之前、push 分支仅纯 push 时退出。教训：修了"包装"绕过却漏了更直接的"语法"绕过——盲区换了一个（→ .codebuddy/hooks/commit_gate.js、pitfalls）
- 2026-12-07 commit_gate 剥 heredoc body（`stripHeredocs`）：提交门禁修复时被自己拦下——commit body 说明文字含 `bash -c "git commit -m \"x\""` 字面量，被"最内层展开"当成真实命令。既有误杀（`MSG_ENFORCE=true` 起 heredoc 内裸 `git commit -m "x"` 字面量即被拒）+ 本次转义引号修复新扩大的面。决策：按 heredoc 结构剥离而非改 message 绕过——hook 看不到 heredoc 边界就只能按结构剥；未闭合剥到末尾（shell 实测后续全为数据）、闭合后命令仍检测（→ .codebuddy/hooks/commit_gate.js、pitfalls）
- 2026-12-07 **待办发现**：ADR 003 决策 2 允许 `wip(scope):` 存档点，但 `COMMIT_RE` type 词表无 `wip`——`MSG_ENFORCE=true` 后任何 wip 提交都被拒，ADR 003 该规则自 `f8f3cdc` 起成死条文（规范允许、门禁禁止，与"句末句号"条方向相反的同构失效）。不在本 PR 范围，登记 pending-rules（→ memory/pending-rules.md）
