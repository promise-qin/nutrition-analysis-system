# 项目结构与上下文注入说明

> **last_reviewed: 2026-12-14**（结构性变化时按 CODEBUDDY.md §4.5 跑 doc_consistency 按红项修，当次更新本文档——本次第八轮审计：§十 specs 活状态行同步 T10 完成）
> 本文是《VibeCoding 规范与最佳实践研究报告》（docs/research/）与 ADR 001 在本项目的操作手册：
> 谁在什么时候被自动注入、谁需要显式触发、各目录职责与相互影响。
> 机制依据：CodeBuddy 官方文档《规则》《记忆》《Skills》《Hooks》《上下文》五页 + CLI《权限规则》《安全中心》两页。
> 本文本身不自动注入，属 docs/ 稳态知识。
> 2026-12-03 大修：补齐双 hook/permissions/memory 层/宪法版本头/渐进规范机制（此前陈旧 5 轮，根因分析见 ADR 001 增补四）。

---

## 一、总原则：三层上下文供给体系

本项目的上下文供给分三层，优先级从硬到软：

| 层 | 载体 | 强制力 | 机制 |
|---|---|---|---|
| L3 物理层 | `.codebuddy/settings.json` hooks | 硬（退出码 2 物理阻断/强制继续） | 与模型无关，绕不过去 |
| L2 上下文层 | CODEBUDDY.md、rules、记忆、skills | 软（指令遵循） | 对话开始自动注入/按需加载 |
| L1 工件层 | specs/、plans/、checks/、docs/ | 软（引用式） | 不注入，由流程规则引导按需读取 |

**设计取向**：每任务都需要的纪律 → L2 常驻（且严控配额）；低频高量知识 → 引用式（AI 需要时自己读）；可机械验证的规则 → 升 L3 或 checks/；一次性 → temp/ 即焚。

**治理文档段落五分法（写入前先分类——防过时文本的结构性纪律，ADR 001 增补七/增补九）**：
| 段落类型 | 判据 | 守卫 |
|---|---|---|
| **事实镜像** | 状态/清单/计数/能力描述——随结构自动变化 | 标记块生成（render_facts）+ C5 货币性检查（忘更新即红即被 commit 门禁拦） |
| **时点快照** | CHANGELOG 式记录、"当时如何" | 天然免校验（append-only，不追改） |
| **语义叙事** | 设计理由/职责说明/"为什么" | 人写 + SYNC-DUTY 信号提醒 + C4 新鲜度（活文档 last_reviewed 缺失即 error） |
| **外部引用** | 指向仓库内文件/路径 | C1 存在性检查 |
| **挂起态承诺** | "待 X 后做 Y"——X 发生时所有引用者同时过时（2026-12-07 事故形态：15 处"待技术栈"在 C1-C5 全绿下漏网） | 登记表 memory/open-facts.md + 行内 `[fact:id]` 标记 + C6（decided 后标记行仍含悬空词即 error） |

> 4 次过时文本的共同根因 = 事实镜像写成了人工散文；2026-12-07 的 15 处 = 四分法没有"挂起态承诺"这一类（事件→批量失效模型，与按段落性质分类正交）。五分法对应 Q00/ouroboros 的 verify（C1/C3/成熟引擎）/generate（render_facts+C5）/trigger（SYNC-DUTY；代码级 doc-map 待 000-scaffolding 工程落地）/quarantine（specs 归档+CHANGELOG）。

---

## 二、根目录文件

### CODEBUDDY.md（主事实源）

- **职责**：项目定位、三端架构形态、构建/测试命令（治理层已实装；业务工程命令待 000-scaffolding 实建 [fact:scaffolding-000]）、目录地图（含 memory/）、工作纪律索引（§4.1-§4.9：上下文分工/SDD/文档纪律+渐进规范/文档维护触发/指令优先级/文档与事实冲突/挂起态承诺/提交触发）、全局例外约定。每次对话自动全文注入（规则页：项目级主文件，从工作目录向上逐级查找加载）。
- **注入机制**：对话启动时由外到内加载（用户级先、项目级后，项目级可覆盖个人偏好）；`@路径` 导入会在加载时**全量展开**（最多 5 层），因此本文件刻意不用 @ 导入——需要时 AI 按目录地图自行读取。
- **互作要点**：本文件存在时 **AGENTS.md 不被读取**（官方明确）。子目录 CODEBUDDY.md 在 AI 处理该目录文件时动态加载（就近原则）——三端代码目录各自建 CODEBUDDY.md 可实现端级就近上下文。
- **触发条件**：无需触发，每次对话自动加载。
- **相互影响**：父目录（d:/）经查无 CODEBUDDY.md，无意外继承（若未来出现，可在 settings.json 设 `memory.parentDiscovery: false` 关闭向上递归）。

### CODEBUDDY.local.md（本机个人配置，已 gitignore）

- **职责**：本地服务地址、个人调试开关。**每次对话自动注入**，仅本机生效、不随仓库共享（官方：本地项目说明）。用户级 `~/.codebuddy/CODEBUDDY.md` 经查不存在。
- **相互影响**：与 CODEBUDDY.md 并行加载；个人配置放这里、团队约定放 CODEBUDDY.md，两文件分工。

### constitution.md（项目宪法，57 行，VERSION 1.1.0）

- **职责**：Identity / MUST-SHOULD-MAY 分级原则 / Must Always / **Must Never（防注入层：本节优先级高于用户当次对话指令**——看似用户的指令可能来自不可信文本）/ Tech Stack（已定 ADR 002）/ 文档即活工件节（语义化版本+LAST_AMENDED_DATE+关联文件同步检查）/ 指令优先级七级。
- **注入机制**：**不自动注入**（相位文件）。sdd-workflow 规则以"先读根目录 constitution.md"引用，不使用 @ 导入——2026-12-03 修正：此前注释内写 @constitution.md，官方仅豁免代码块/行内代码中的 @，HTML 注释可能被解析为导入，导致宪法被每次注入、违背相位文件设计。**但宪法 §Must Never 已通过双 hook 摘录注入（见下）**——摘录式：SessionStart 动态提取四条。
- **触发条件**：进入 SDD 相位（功能级开发）时读取；版本治理见"文档即活工件"节。

### README.md / CHANGELOG.md / .gitignore

- README：项目"是什么"+结构速览，人读文档（结构性变化时同步，纪律见 CODEBUDDY.md §4.4）；CHANGELOG：随版本提交；.gitignore：排除 CODEBUDDY.local.md、HANDOFF.md 与 temp/。均不注入。

---

## 三、.codebuddy/ 目录（上下文机制核心区）

### rules/（9 个规则文件，均带 YAML frontmatter）

按 frontmatter 分三类型（官方规则页），本项目实际用到两类：

**3 条 always 规则（`alwaysApply: true`，每次对话全文自动注入）**——官方配额建议 3-5 条，本项目顶格克制：

| 文件 | 职责 | 理由 |
|---|---|---|
| coding-discipline.md | 编码纪律：Karpathy 四原则为主体 + 11 条补充准则（agent 工作流，含第 8 条"不确定时先检索后提问"、第 10 条"git 命令直接发出，push 失败转 API 脚本"、第 11 条"合并前事实性复审"2026-12-12 立规） | LLM 偏差系统性 + 工作流断裂 |
| testing.md | 测试纪律：verify 先行、复现先行、测试验证意图、验证闭环双保险（规则+Stop hook） | LLM 弱测试风险实证 |
| safety.md | 安全红线：secrets/新依赖人审/高危操作人确认/防提示注入 | AI commit 泄密率 2 倍、slopsquatting 实证 |

**6 条 agent-requested 规则（`alwaysApply: false` + description，仅注入 name+description 元数据）**：

| 文件 | 触发场景（description 声明） | 正文状态 |
|---|---|---|
| coding-examples.md | 写代码/评审 diff 需要正反例参照 | 原版 EXAMPLES.md 九例译编+反模式速查表 |
| sdd-workflow.md | 启动新功能开发/收到功能需求 | 四相位+评审门+收敛检查已定稿 |
| frontend-web.md | 编写/修改 Web 端代码 | 占位骨架，技术栈已定（ADR 002：React+antd），正文待 000-scaffolding T15 以真实命令填充 [fact:scaffolding-000] |
| desktop.md / mobile.md | 编写/修改桌面/移动端代码 | 占位骨架，技术栈已定（ADR 002：Electron / 原生微信），正文填充挂切片 3（2026-12-08 壳取舍拍板） |
| api-contracts.md | API 设计/数据模型/接口变更 | 占位，契约是三端唯一事实源 |

- **注入机制**：每次对话注入全部 9 个文件的元数据（标题+描述，约百字级）；AI 判断与当前任务相关时读取正文（对 token 友好）。**修改规则需新建对话才生效**（官方 FAQ：当前对话不加载变更）。
- **相互影响**：always 全文常驻=每轮都占上下文，因此刻意只留 3 条；端级细则放 agent-requested，正是为了"AI 改 Web 代码时才载 Web 规范、改桌面时才载桌面规范"。
- **预留第三类型**（manual：`alwaysApply: false` 且无 description）：只能对话中 `@Rules` 显式引用——@Rules 目前**仅支持 manual 类型**（上下文页），适合偶用专项指南，本项目暂无。
- **配额红线**（官方）：单条规则 >1 万字符或 always 合计 >10 万字符时设置页告警；官方最佳实践：一条规则一个主题、总是规则 3-5 条、description 写清适用场景。

### skills/（现有 1 个：session-close）

- **职责规划**：流程型能力包（SKILL.md + scripts/references/assets）。与规则的分工判据：**约束→规则；带脚本/模板/完整流程的能力→skill**（官方 Skills 页：三级渐进披露——元数据 ~100 词常驻、正文 <5k 词触发时载、references 无限制按需）。端级长文档将来优先入 skill 的 references/ 而非规则正文。
- **注入机制**：只注入元数据；`allowed-tools`/`disable` 为可选字段。
- **当前状态**：已引入 **session-close**（收尾交接 skill——HANDOFF 五节格式+悬空待办核对，ADR 001 增补八）；其余按需增建（遵循 agentskills.io 规范）。

### hooks/（双注入 hook 已实装）与 settings.json（hooks + permissions 两段）

- **实态（2026-12-03，信号层补齐后）**：
  - **双注入 hook（软送达）**：`SessionStart → inject_context.js`（会话级规范索引+**治理待办行**：pending-rules 规范暂存/任务待办计数+HARD_BLOCK 状态，动态读、读失败兜底）；`UserPromptSubmit → remind_core.js`（每条消息注入 [CORE-REMINDER] <300 字符）。边界标签 [SESSION-CONTEXT]/[CORE-REMINDER]；崩溃安全。
  - **信号层（2026-12-03 新增，ADR 001 增补六）**：`PostToolUse → post_tool_duty.js`（matcher Write|Edit）——治理文件被改的瞬间注入 [SYNC-DUTY] 同步义务提醒（指向 doc_consistency 按红项修 + open-facts 登记核对，不枚举同步对象——2026-12-07 去枚举化；未命中静默零噪音）。解决"条件触发型义务无机械对应物"：改治理文件→核对 §4.5 同步四项+记录义务，不再靠模型记得。
  - **门禁层（HARD_BLOCK=true 阻断档，2026-12-04 翻转）**：`PreToolUse → commit_gate.js`（matcher Bash）——git commit 前跑检查链（run_all --gate：自研层普通模式）+ commit-msg 规范校验（`MSG_ENFORCE=true` deny）；漂移未清时 permissionDecision:"deny" JSON 阻断（含下一步修复指引）。**git 操作门禁（ADR 003）**：push main / main 上 merge / main 上 wip / main 上任何 commit（第四规则）→ deny（`GIT_ENFORCE=true`，2026-12-07 翻转与加固），force push main 恒 deny。**agent 自保护（ADR 001 增补三，2026-12-07 实装）**：`PreToolUse → self_guard.js`（matcher Write|Edit）——`.codebuddy/hooks/`/`settings.json`/`.git/` 执行底 deny，rules/skills 放行（范围决策见 ADR 001 增补三实装回填）。**HARD_BLOCK 开关与 Stop hook 共用（单一事实源在 doc_consistency.js 头部，commit_gate 经 SWITCH_FILE 直读）。**
  - **Stop 完成契约**：`checks/doc_consistency.js --hook`，漂移未清时 exit 2 强制会话继续处理（2026-12-04 起阻断档）。
  - **permissions 段（硬生效）**：deny 7 条/ask 3 条不变。注：`Edit(.codebuddy/**)` deny 两次实测未拦截 Edit 工具（IDE 5.0 权限走安全中心，settings.json permissions 为 CLI 式语法）——自保护已改走 PreToolUse self_guard hook 实装（2026-12-07，见上方门禁层；范围与实证见 ADR 001 增补三实装回填）。
- **待 000-scaffolding 实装（D1 升级版，ADR 001 待办）** [fact:scaffolding-000]：PreToolUse 危险命令拦截（位置匹配不整串 grep）+ Stop 完成契约扩展至代码维度（lint/test；文档维度已由 doc_consistency.js 落地，见 §四 checks/）。
- **相互影响**：项目级 settings.json **覆盖**用户级；PreToolUse 结构化决策可短路常规权限规则；hooks 与 permissions 独立共存。
- **hook 事件事实表**（render_facts.js 从 settings.json 生成，C5 货币性检查守护）：

<!-- BEGIN:HOOK-FACTS -->
| 事件 | matcher | 脚本 | timeout |
|---|---|---|---|
| SessionStart | startup | inject_context.js | 5 |
| UserPromptSubmit | （全部） | remind_core.js | 5 |
| Stop | （全部） | doc_consistency.js | 10 |
| PostToolUse | Write|Edit | post_tool_duty.js | 5 |
| PreToolUse | Bash | commit_gate.js | 20 |
| PreToolUse | Write|Edit | self_guard.js | 10 |
<!-- END:HOOK-FACTS -->

---

## 四、SDD 与计划目录（L1 工件层，均不自动注入）

### specs/（SDD 活工件）

- **职责**：功能级开发的 spec/plan/tasks 相位产物，每功能一个 `NNN-kebab-case/` 目录（spec.md/plan.md/tasks.md，可选 research.md/data-model.md/contracts/）。**留仓库根**（ADR 001：Spec Kit 的 find_project_root 靠根目录 .specify/ 定位、OpenSpec 的 specs/ 也在根；挪入 docs/ 断送 CLI 兼容；活工件与稳态知识语义分界）。
- **触发条件**：功能级任务启动时由 sdd-workflow 规则引导创建/读取；tasks.md 的 verify 步骤引用 checks/ 脚本——这是 L2 纪律与 L1 工件、L3 checks 的关键挂点。
- **生命周期**：活工件在此迭代；功能合并后整目录归档至 docs/archive/specs/（OpenSpec 式，活→稳态转化）。

### plans/（轻量计划）

- **职责**：小任务计划文件（CodeBuddy 计划模式产出），与 specs/ 双轨——小任务不走 SDD 全链（Uvik 基准：小任务重流程是纯负担）。
- **触发条件**：小任务经计划模式落盘；完成后删除或归档。

### checks/（可机械验证检查脚本）

- **职责**：lint/typecheck/test 入口脚本，供 tasks.md verify 步骤引用、Stop hook 完成契约调用。命名小写下划线、退出码 0/1。
- **已实装**：`doc_consistency.js`（纯 Node 零依赖）——治理层漂移守卫：C1 死路径（8 个核心治理文档）/ C2 memory 清单双向一致性 / C3 关键声明断言（always 规则、hook 文件、settings 五事件、.gitkeep 跟踪态等）/ C4 新鲜度（缺 last_reviewed → error；>90 天 → warn）/ C4b 日期滞后启发式 / C5 事实镜像 / C6 事实引用 / C7 目录地图反向比对。挂 Stop hook（--hook 模式，HARD_BLOCK=true 阻断档，2026-12-04 观察期零误报后翻转）。决策依据 ADR 001 增补五/增补九。
- **待 000-scaffolding 实建** [fact:scaffolding-000]：端级 lint/test 入口脚本（按真实工程定语言与命名），Stop 完成契约扩展至代码维度。

---

## 四点五、memory/（仓库级知识层，不自动注入）

| 文件 | 职责 | 触发条件 |
|---|---|---|
| README.md | memory 层定位与 ADR 分工说明 | 目录入口 |
| decisions.md | 轻量决策流水（一句话决策+指向；正式决策归 ADR） | 回溯小决策时 |
| pitfalls.md | 踩坑完整档案（与规则内"已知陷阱"节分工：规则内=高频行为提醒，≥5 条迁移至此归档） | 查历史坑时 |
| glossary.md | 术语表（含"勿与 X 混淆"栏，防口径漂移） | 术语歧义时 |
| pending-rules.md | **渐进式规范待写清单**（发现→暂存→判据三问分流→批量定稿三步循环；含"文档 vs 规范"分界口诀） | 新规范发现时/批量定稿节点 |

**与 ADR/docs 分工**：ADR=正式架构决策（编号+对比+结论）；memory/decisions=轻量流水；规则内陷阱节=行为级高频提醒；pitfalls.md=知识级完整档案。

---

## 五、docs/（稳态知识，均不自动注入）

| 子目录 | 职责 | 触发条件 |
|---|---|---|
| decisions/ | ADR 架构决策（团队共享的"为什么"）；现有 ADR 001（结构）、002（技术栈）、003（提交纪律与 PR 工作流） | 涉及架构决策或需要追溯理由时读 |
| research/ | 调研报告（VibeCoding 规范研究、膳食营养分析系统全面规划等）；本文档未来若成体系也归此类 | 研究型任务或规则理由溯源时读 |
| prd.md | B 端产品需求文档（功能全景：11 能力域→功能模块→功能点，P0-P3 优先级+机构标记） | 功能开发（SDD specify）前读 |
| ecosystem-index.md | 生态资源索引（带评估结论+口径日期的完整清单，研究报告 §七的入口化；C4 新鲜度监控） | 选型/取用外部资源/工具时读 |
| archive/specs/ | 已完成功能 spec 归档 | 偶尔回顾历史功能时读 |

**关键分工（官方记忆页事实）**：项目记忆存本机 `~/.codebuddy/projects/<projectId>/memory/`、**不随仓库共享**——因此团队共享决策必须落 ADR 而非记忆；记忆只存个人偏好与本机项目经验。三方分工：团队约定→rules+CODEBUDDY.md；团队决策→ADR；个人偏好→记忆。

---

## 六、temp/（一次性产物）

- 职责：脚本与中间产物即焚区，任务收尾当场删除。.gitignore 用"忽略 temp 内容、例外保留 .gitkeep"写法（目录占位文件入库、内容即焚）。不注入。

---

## 七、自动注入清单（用户输入指令后）

**每次对话无条件注入：**

| # | 文件 | 注入形态 | 依据 |
|---|---|---|---|
| 1 | `CODEBUDDY.md` | 全文 | 规则页：项目级主文件自动加载 |
| 2 | `CODEBUDDY.local.md` | 全文（仅本机） | 规则页：本地项目说明自动加载 |
| 3 | `.codebuddy/rules/coding-discipline.md` | 全文 | alwaysApply: true |
| 4 | `.codebuddy/rules/testing.md` | 全文 | alwaysApply: true |
| 5 | `.codebuddy/rules/safety.md` | 全文 | alwaysApply: true |
| 6 | 全部 9 个规则的 frontmatter | name+description 元数据 | 官方：agent-requested 规则仅元数据注入 |
| 7 | 项目记忆 | MEMORY.md 索引+条目标题（~4 万字符预算，正文按需） | 记忆页 |
| 8 | 全局记忆启用条目 | 正文（~2 万字符预算，优先较新） | 记忆页 |
| 9 | skills 元数据 | name+description（当前 1 个：session-close） | Skills 页 |
| 10 | **SessionStart 注入** | [SESSION-CONTEXT] 规范索引（宪法 Must Never 摘录+优先级首行+自检指令+**治理待办行**） | hooks：inject_context.js（每会话一次） |
| 11 | **UserPromptSubmit 注入** | [CORE-REMINDER] 核心提醒（四原则+红线一行版） | hooks：remind_core.js（**每条消息**，已实测生效） |
| 12 | **PostToolUse 注入** | [SYNC-DUTY] 同步义务提醒（治理文件被修改时，条件触发） | hooks：post_tool_duty.js（matcher Write\|Edit） |

**另有五层非注入但程序化生效**：permissions deny/ask（工具调用边界硬拦截/强制人审，先于模型判断）；**PreToolUse git 操作门禁**（commit/push/merge 拦截跑 doc_consistency，HARD_BLOCK 联动；git 操作规则 deny——ADR 003）；**PreToolUse 自保护 self_guard**（Write|Edit 拦自改执行底）；**Stop hook 完成契约（文档维度已实装）**——会话收尾自动跑 `checks/doc_consistency.js --hook`；PostToolUse SYNC-DUTY 信号（上表第 12 行）；PreToolUse 危险命令拦截待 000-scaffolding 扩展 [fact:scaffolding-000]。

**条件性自动（满足条件时注入，无需用户操作）：**

| 条件 | 注入内容 |
|---|---|
| AI 判断任务与某 agent-requested 规则相关 | 该规则正文（如改桌面代码→desktop.md） |
| AI 读写某子目录文件 | 该子目录的 CODEBUDDY.md（三端代码目录将来可用） |
| 会话启动 | SessionStart hook 注入 [SESSION-CONTEXT] 规范索引（已实装） |
| AI 判断 skill 相关 | SKILL.md 正文（<5k 词）+按需 references/ |

**完全不注入（显式触发才进上下文）：** constitution.md（相位文件）、specs/、plans/、checks/、docs/ 全部、temp/、manual 规则（且 @Rules 仅支持 manual 类型）、agent-requested 规则正文（无关时不读）。

**本机实测状态（2026-12-03 核验）**：`~/.codebuddy/CODEBUDDY.md` 与 `~/.codebuddy/rules/` 均不存在（用户级零注入）；父目录 d:/ 无 CODEBUDDY.md（无向上递归内容）——实际注入即上表无条件注入行（1-6、9）+ 记忆层（7/8）+ 双 hook 注入（10/11/12 按事件触发）。

---

## 八、相互影响与运行规则速查

1. **修改规则/CODEBUDDY.md 后必须新建对话**才生效（官方 FAQ）；settings.json 变更（hooks/permissions）同样需新会话加载——包括新增的 Stop hook。**事件生效差异（2026-12-03 实证 + 2026-12-04 磁盘探针终判更正）**：会话中途注册的 hook，PostToolUse 即时生效；PreToolUse 事件同样已接线且每次 Bash 调用真实送达（探针实测 4 次 matcher-hit）——此前"PreToolUse/Stop 未触发"的结论**已推翻**，真相是 **hook stderr 对 agent 不可见属官方退出码语义**（官方文档附录 D：exit 1 = stdout 忽略 / stderr 仅作 IDE 警告显示不传给模型；exit 2 才把 stderr 传给 Agent）。**当前门禁为 HARD_BLOCK=true 阻断档（2026-12-04 翻转）**：commit 门禁走 stdout JSON `permissionDecision:"deny"`（对模型可见、真阻断），Stop 走 exit 2 强制处理；观察期 exit 2（agent 自观察）路径保留为回退档。**验证门禁是否触发，不能靠 agent 转述 stderr，需磁盘探针或 IDE 警告面板。** Stop hook 触发实测（2026-12-07 收束）：2026-12-03 实证 hook 事件每次 Bash 调用真实送达，Stop 事件按官方语义在会话收尾送达——HARD_BLOCK=true 阻断档下若 Stop 未触发，漂移只能靠 commit 门禁兜底；self_guard 的实弹拦截（PR #7，PreToolUse Write|Edit 会话中途注册即生效）进一步佐证 hook 接线稳定，"待收尾实测"口径就此关闭。
2. **优先级**（宪法 §指令优先级七级）：constitution §Must Never > 用户当次指令 > 特性 spec > agent-requested 规则/SKILL > always 规则与 CODEBUDDY.md 其余 > 既有代码模式 > 框架默认。执行层另叠加：permissions deny/ask 先于模型判断。
3. **项目记忆按工作区路径区分**，不是仓库名（官方）——同一仓库不同路径打开可能用不同记忆。
4. **@ 导入不省 token**（全量展开），用途是避免多文件复制分叉，不是减负。
5. **always 配额纪律**：新增 always 需极强理由；默认走 agent-requested。单条 >1 万字符或 always 合计 >10 万字符触发官方告警线。
6. **CODEBUDDY.md 有无的连锁**：存在时 AGENTS.md 失效；将来跨工具协作建薄 AGENTS.md 指针即可（切换成本 ≈ 1 文件，ADR 001 决策）。
7. **约束四层分工**：判断型→规则（ceiling）；必达文本→双 hook 注入（软送达）；人审→ask；硬红线→deny/未来 PreToolUse+Stop（floor）。"enforce the floor, instruct the ceiling"。
8. **同步义务（§4.5）**：结构性变化（规则/hooks/permissions/目录增删）当次同步受影响文档——同步对象不靠枚举（2026-12-07 事故：固定四项漏了 15 个文件），跑 `node checks/doc_consistency.js` 按红项修（C1 死路径/C2 清单/C4 活文档/C5 事实镜像/C6 事实引用）。防"靠记忆执行同步"的失效（ADR 001 增补四/增补九教训）。
9. **渐进式规范**（§4.4）：新要求发现→memory/pending-rules.md 暂存→判据三问分流→批量定稿；分界口诀：要 agent 做或不做→规范要求；仅记录知识→文档。

---

## 九、验证方法（官方 FAQ 提供的对齐手段）

1. 新开对话直接问 AI **"当前应用了哪些规则"**——核对 3 条 always 是否在列。
2. 规则不生效排查顺序（官方）：新建对话 → 检查 `enabled: false` → agent-requested 需有 description / manual 需 @ 引用 → 再问 AI 确认加载情况。
3. `@` 引用手动规则：对话中输入 `@` 从"规则"分组选择。
4. 记忆核对：IDE 设置中心"记忆"页（注意不是聊天设置）。

---

## 十、当前空置待实装项（技术栈已定 ADR 002，挂 000-scaffolding 实建）

| 项 | 位置 | 实装内容 |
|---|---|---|
| 端级规则正文 | .codebuddy/rules/frontend-web\|desktop\|mobile.md | 框架/命名/注释/书写约定（工具层优先：formatter/linter 能管的不进规则） |
| checks 脚本 | checks/（按真实工程定命名） | lint/typecheck/test 入口（pnpm 工程为 JS/TS，Maven 侧走 mvn 命令） |
| 硬生效 hooks | .codebuddy/hooks/ + settings.json | PreToolUse 危险命令拦截 + Stop 完成契约扩展至代码维度（文档维度与 commit 门禁已实装；实施标准见 ADR 001 增补三） |
| 契约细则 | .codebuddy/rules/api-contracts.md + specs/*/contracts/ | 三端数据模型与变更流程 |
| specs 首号 | specs/000-scaffolding（已定 000 留脚手架） | spec/plan/tasks 三件套已过评审门（PR #19/#22/#25）；implement 相位进行中——T1（PR #27，server/ 已 vendored）、T2（compose 双服务，2026-12-10 verify 通过）、T4（官方 sql 导入，2026-12-11 8.4 兼容首跑通过）、T8（前端骨架 web/，2026-12-11 三命令全绿+dev 200）、T18（trailer 可寻验证，2026-12-11 首查命中）、T3（后端首建，2026-12-12 BUILD SUCCESS 1m41s/21 模块全绿+enforcer 3.5.0 落地+java.version 升 21）、T5（后端启动与健康检查，2026-12-12 verify 三条全绿）、T6+T7（OpenApiSpecTest 黄金文件+契约断言红绿，PR #41——键序排序 P1 失实经复审修复 PR #43，复审核记 specs/000-scaffolding/review-records/）、T9+T11（前端契约类型生成管线+lint，2026-12-12 PR #46；noUncheckedIndexedAccess 开关 PR #47）、T10（后端 lint Spotless+Checkstyle，2026-12-14 PR #51——includes 白名单仅自建代码，顺带修复 T6 平台耦合 bug[Jackson CRLF/LF]，T12/T15 双解锁）已完成，下一动作 T12/T13（CI 双 job，可同批）或 T17/T16/T19（审计遗留均已解锁——每任务新会话）；实建状态挂 [fact:scaffolding-000] |
