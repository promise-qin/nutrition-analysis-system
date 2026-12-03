# Vibe Coding 项目建设规范与最佳实践——GitHub 全面检索与系统分析报告

> 研究日期：2026-12-02
> 数据来源：GitHub 仓库/官方文档/学术实证（arXiv）/独立基准/社区实践，共 6 轮深度检索
> 用途：规范梳理 + 方案对比 + 待确认问题 + 讨论议题，供深入讨论

---

## 〇、先决问题：三个必须区分的定义口径

讨论任何"VibeCoding 规范"之前必须先钉死口径，否则全部结论会互相矛盾：

| 口径 | 定义 | 提出者 | 典型场景 |
|---|---|---|---|
| **窄义 vibe coding** | 用 LLM 写代码且**不审阅、不读 diff**，"能跑"即验收 | Karpathy（2025-02-02 原推）/ Simon Willison（2025-03-19 收窄） | 一次性周末项目、个人工具 |
| **宽义 vibe coding** | 任何用自然语言提示 AI 写出的软件 | Collins 词典 2025 年度词（2025-11-06）、大众媒体 | 大众叙事，工程上无意义 |
| **agentic engineering** | 人管架构/规格/验收做监督，agent 负责实现——**工程行为而非 vibe 行为** | Karpathy 周年帖（2026-02-04） | 专业默认工作流 |

**三个已知口径陷阱（证据充分）：**
1. "YC W25 25% 团队 95% 代码 AI 生成"问的是 AI 生成占比，**与是否审阅无关**，不能当作 vibe coding 普及率证据。
2. GitHub `vibe-coded` topic 标签不可靠：`termux/proot-distro`（3.6k★ 成熟基础设施）也被打了该标签；arXiv 2611.38347 因此必须人工复核样本。
3. 网传"AGENTS.md 规范规定五大核心 Section/JSON manifest"与官网"无必填字段、纯 Markdown"直接矛盾，属二手讹传。

**本报告立场**：所梳理的"规范"绝大多数属于 **agentic engineering**（对 Karpathy 窄义的工程化收编），而非鼓励不审代码。窄义 vibe coding 在社区共识中仅适用于低风险一次性项目（Willison：用在他人身上是"极不负责任的"）。

---

## 一、研究范围界定（六域）

| 领域 | 覆盖内容 | 本报告证据充分度总体评级 |
|---|---|---|
| A 项目结构 | AGENTS.md/CLAUDE.md/Cursor Rules/记忆文件/目录布局 | **强**（官方规范+三份独立普查） |
| B 工作流程 | SDD（Spec Kit/BMAD/Kiro/OpenSpec/Taskmaster）、计划文件化、迭代节奏 | **中强**（有一份独立基准+一份强批评） |
| C 编码约定 | 审阅金规则、文件规模、DRY 取舍、认知债 | **中**（实践共识多、量化少） |
| D 工具链 | MCP/Agent Skills/Agent Plugins/hooks/worktree/CI | **强**（协议规范+大量安全实证） |
| E 协作方式 | 团队契约、AI 贡献标注、评审保留区 | **中**（普查数据有、约定分歧大） |
| F 质量保障 | 测试/CI 门禁/代码审查/安全（提示注入/slopsquatting/secrets） | **强**（arXiv+GitGuardian+OWASP） |

**证据分级标准（全文适用）：**
- **A 级**：一手官方规范，且有两家以上独立来源的量化实证
- **B 级**：单一独立实证，或官方规范+旁证
- **C 级**：社区/知名从业者实践共识，无独立量化
- **D 级**：厂商自述、轶事、无法核验口径的数据（仅作线索）

---

## 二、规范要点总结（按领域，每条含：来源依据 / 适用场景 / 局限 / 证据级别 / 采纳状态）

### A. 项目结构规范

#### A1. 用 AGENTS.md 作为跨工具的项目级指令单一事实来源 【广泛采纳】

- **内容**：仓库根放一份纯 Markdown 的 AGENTS.md，写项目概述、构建/测试/lint 精确命令、目录地图、与默认习惯不同的约定、禁区；monorepo 每个包嵌套一份，**就近优先**（离被编辑文件最近的赢，用户聊天指令覆盖一切）。
- **来源依据**：agents.md 官网（OpenAI Codex、Amp、Google Jules、Cursor、Factory 2025-08 联合发布；2025-12-09 捐赠 Linux Foundation 旗下 AAIF）；官网自述 60k+ 开源项目采用；三份独立普查互相印证（GitHub Ranking 前 1,866 活跃仓库 34% 至少一份、其中 78% 用 AGENTS.md；arXiv 对 22,854 个 ≥1000★ 项目普查 26.3%、最高星档 59.6%；昱拓自测星数前 300 中 99 个 AGENTS.md；Stride 对 7,370 个 ≥5,000★ 仓库普查 25.3%）。
- **适用场景**：任何有 agent 参与的多工具仓库；TypeScript（73%）> Go（58%）> Rust（52%）> Python（49%）> C#/Java（36%）——语言差异显著。
- **局限**：
  1. **是"上下文"不是"强制"**——所有厂商文档口径一致，指令文件不构成 enforcement；
  2. 双文件漂移：约 30/209 同时维护 AGENTS.md+CLAUDE.md 的项目在无声分叉；
  3. 长度失控：中位 8,707 字符/13 章节，最长 117K 字符（上下文黑洞）；Codex 硬截 32 KiB；Claude Code 官方建议 ≤200 行；
  4. ETH Zurich 研究反面证据（Red Hat 2026-07 引）：**模型自动生成的、充满通用常识的上下文文件反而损害 agent 表现**——手写的项目特定内容有益，机器灌水有害。
- **证据级别：A**。**采纳状态：广泛采纳（事实标准）**。

#### A2. CLAUDE.md 仅作指针：`@AGENTS.md` 导入模式 【广泛采纳】

- **内容**：AGENTS.md 为唯一事实来源；CLAUDE.md 只写一行 `@AGENTS.md`（+可选几行 Claude 专属内容）；`.github/copilot-instructions.md` 同理可选一行指针。
- **来源依据**：Claude Code 官方文档（CLAUDE.md 五层加载：managed policy→user→project→local(已弃用)→嵌套懒加载；`@path` 导入递归最大 4 跳；导入**不省 token**，全量展开）；Jared Lynskey 实机实验（Claude Code 2.1.328）：只有 AGENTS.md 时生效，一加 CLAUDE.md，AGENTS.md 被**静默忽略**（v2.1.277 起才支持回退且仅在无 CLAUDE.md 时）。Codex/Cursor 文档不提 CLAUDE.md——纯 CLAUDE.md 仓库对这两个工具等于什么都没写。
- **适用场景**：混用 Claude Code 与 Codex/Cursor/Copilot 的团队。
- **局限**：跨平台软链接有坑（Windows 需开发者模式；`core.symlinks=false` 的 clone 检出为文本）；`/config` 的双读设置不能随仓库提交（只认用户级/托管级）。
- **证据级别：A**。**采纳状态：广泛采纳**。

#### A3. Cursor Rules 用 frontmatter 四模式，80% Auto Attached 【广泛采纳】

- **内容**：`.cursor/rules/*.mdc`（旧版 `.cursorrules` 已弃用）四种触发模式由 frontmatter 三字段组合推断：Always（`alwaysApply: true`，常驻）/ Auto Attached（`globs` 匹配时加载，主力）/ Agent Requested（仅 `description`，agent 自判，**不稳定**）/ Manual（仅 `@` 引用）。社区推荐配比 **约 80% Auto + 10% Always + 10% Manual**；Always 滥用是头号错误。
- **来源依据**：Cursor 官方文档+多篇中文一线实践帖一致收敛。
- **局限**：`Agent Requested` 判断不稳定，生产环境建议精确 glob；"Negative rules/Decision rules"是**写法约定而非引擎特性**（社区分类法，非 Cursor schema）。
- **证据级别：B**。**采纳状态：广泛采纳（Cursor 生态内）**。

#### A4. 仓库即记忆：计划/检查/证据目录化 【新兴，证据增长中】

- **内容**：把 agent 的持久记忆放进版本化文件而非对话：`PLANNING.md + TASK.md` 两文件法（Cole Medin）；`task_plan.md + findings.md + progress.md` 三文件法；`docs/claude/` 按主题拆分+按需引用（Jared Lynskey 2,123 行砍到 142 行的案例）；`plans/ + checks/ + evidence/ + docs/debt/` 约束分层（Robust-IO 模板："反复出现且可机械判断的规则应从文字提升为 check"）。
- **来源依据**：多位从业者独立收敛到同构方案；Anthropic 官方确认根 CLAUDE.md 在 /compact 后重注入而会话内 todo 不会——文件化是上下文断点的唯一可靠恢复手段。
- **适用场景**：长周期多会话任务、agent 跑批、上下文压缩频繁的项目。
- **局限**：纯实践共识，无量化对照；目录结构无标准，团队自定。
- **证据级别：C**。**采纳状态：新兴（多源收敛但无规范统一）**。

#### A5. "隔离舱"模式：刻意放松 DRY、压缩共享内核 【争议】

- **内容**：多人并行 vibe coding 时，允许低稳定度逻辑在业务边界内复制（"WET 适度"），共享内核只留真正稳定的东西，把合并冲突面积降下来；配合短分支。
- **来源依据**：单一中文实践帖（adu666），以 GitClear"代码克隆增 4-8 倍"为反面背景提出的反向适应。
- **适用场景**：多 agent 并行开发同一 monorepo 的团队。
- **局限**：**与 GitClear 纵向数据正面冲突**（复制粘贴超重构、克隆激增是结构性退化信号）；是"适应工具缺陷"还是"合理工程取舍"未有一致结论；无独立验证。
- **证据级别：D**。**采纳状态：争议（孤证）**。

---

### B. 工作流程规范

#### B1. 规格驱动开发（SDD）：spec → plan → tasks → implement 相位化 【快速增长，效益证据边缘】

**两条路线：**
- **产物派**：GitHub **Spec Kit**（CLI `specify`；constitution→specify→plan→tasks→implement→converge；工具无关 30+ 集成；v1.0 起三入口+extensions/presests）；**OpenSpec**（`specs/` 现状 + `changes/` 增量，delta spec ADDED/MODIFIED/REMOVED，归档并回主 spec，主打 **brownfield**）；**Kiro**（AWS，每 feature 三文件 requirements/design/tasks，EARS 句型 `WHEN [event] THE SYSTEM SHALL [behavior]`，绑定 Kiro IDE）；**Taskmaster**（PRD→带依赖任务图，`next` 给未阻塞任务，MIT+Commons Clause）。
- **角色派**：**BMAD Method**（6+ markdown 人格接力：分析师→PM 产 PRD→架构师→PO→SM 拆 story→开发，四阶段 Analysis/Planning/Solutioning/Implementation；三档规模自适应）。

**核心实证（Uvik Software 独立基准，50 个生产 Python 工单×4 框架+无规范对照）——本领域最重要的独立数据：**

| 方案 | 合并率 | 每单成本 | 耗时中位 |
|---|---|---|---|
| OpenSpec | 84% | $2.71 | 36min |
| Kiro | 82% | $2.35 | 41min |
| BMAD | 82% | $4.23 | 55min |
| Spec Kit | 80% | $3.33 | 44min |
| **无规范对照** | **72%** | **$2.43** | **29min** |

- **解读**：质量约 +10 个百分点（作者自承噪声带 ±10pp，**刚好在边缘，不足以排名**）；成本打平无优势；**更慢**。"总 token 降 45%"类厂商说法只算了构建阶段分母，规范阶段占 28-44% 被略去。
- **强批评（Birgitta Böckeler，martinfowler.com 2025-10）**：Kiro 修小 bug 被拆 4 stories/16 验收标准="用大锤敲核桃"；Spec Kit 让她"宁可 review 代码也不想 review 这些 markdown"；agent 仍会无视既有类目重复生成；同一 spec 多次生成结果不同（非确定性）；brownfield 导入更费工。
- **学理分级（arXiv 2602.00180）**：spec-first（先写后丢）→ **spec-anchored（并存靠测试同步，多数生产系统甜点）** → spec-as-source（规格即源码，仅 Tessl 押注）；风险=spec rot 与 false confidence（错误规格产出忠实的错误程序）。
- **Thoughtworks Radar**：SDD=Assess（2025-11）；Spec Kit=Assess（2026-04），价值主要在 brownfield，资深工程师得益最多。
- **适用场景共识**：中大型 greenfield、企业合规、长周期多会话（Taskmaster）、存量增量改造（OpenSpec）。**一次性原型/单行修复/简单 CRUD 一致认为是纯负担**。
- **局限**：BMAD 学习曲线约 2 个月、token 贵（实测 $200/项目）、有"两天只产出 PRD 零行代码"案例、六个"专家"是同一 LLM 换 system prompt 无跨会话记忆、**默认路径无安全/威胁建模环节**（LinkedIn 讨论）。
- **证据级别：B**（独立基准存在但单源；批评侧有 martin fowler 权威度）。**采纳状态：快速增长、效益证据边缘——新兴偏争议**。

#### B2. 计划文件化 + 每任务新会话 【广泛采纳】

- **内容**：计划/任务写进仓库文件（存活于上下文压缩）；每个 task 开新会话避免上下文污染；每个 task 一个 acceptance criteria/proof；Allegro 实践：任务拆到"能在单一 context 内实现并测试"。
- **来源依据**：Claude Code 官方（plan mode→审批→持久化任务清单→subagent 并行）；Anthropic 最佳实践（"Interview me until you could write the spec"、SPEC.md+subagent 对照审 diff、审查者加"skip style"防过度抽象）；多位从业者独立收敛。
- **局限**：无量化；"文件长在仓库里"不等于"agent 会读"——仍需全局规则强制。
- **证据级别：B**。**采纳状态：广泛采纳**。

#### B3. 短分支 + Trunk-Based + 特性开关 【新兴，适用于多 agent 并行】

- **内容**：AI 单小时产出超常规一天量→特性分支寿命 ≤1 天、一天 ≥3 次合并主线、不完整功能用 feature flag 遮蔽。
- **来源依据**：单一实践帖+TDD 常识迁移。
- **局限**：孤证；与团队现有 release 节奏可能冲突。
- **证据级别：C**。**采纳状态：新兴**。

---

### C. 编码约定

#### C1. Willison 金规则："不能向别人解释的代码不提交" 【原广泛共识 → 正在松动为争议】

- **来源依据**：Willison 2025-03 立规；2026 年 Heavybit 播客自述"已不再审查每一行，即使是生产代码"（"偏差正常化"：AI 每次写对都让下次盲信更容易），并引发"Hacker News 八百条评论"级争论。Lemmer-Webber 反击（"The Tower Keeps Rising"）：vibe-coded 系统"抽象套抽象、无人理解、需要 LLM 解释自己的代码"——循环闭合。
- **现状评级**：**这是 2026 年最大的争议焦点**。一派（"vibe coding 与 agentic engineering 正在合流"）认为当 agent 足够可靠时逐行审查可降级为按证据强度分级审查（kurohsu.dev 提出工作定义："人类依证据强度决定审视深度"）；另一派认为这是"包装精致的摆烂"。
- **证据级别**：规则本身 **B**（权威人物+广泛引用）；松动趋势 **C**（自述+社区争论，无量化）。
- **采纳状态：名义上广泛采纳，实际执行正在分化——争议**。

#### C2. 文件 ≤500 行、新会话常开、一 prompt 一功能 【C 级实践共识】

- 来源：Cole Medin 黄金规则（"长文件会幻觉"）；Simon Willison 八模式（"写代码便宜了，好代码仍然昂贵"、囤积已解问题做技巧仓库、AI 时代核心能力=知道该写什么/知道好代码长什么样/知道如何让 AI 不跑偏）。
- 局限：500 行是经验值无实证；Willison 八模式是个人方法论。
- **证据级别：C**。**采纳状态：广泛流传的实践共识**。

#### C3. 认知债管理：把 prompt/plan/决策写回仓库 【新兴概念，快速升温】

- **内容**：区别于技术债（代码质量差要重构），认知债=**人不懂代码**（能跑但无法自信推理、规划新功能变难）。对策：把 agent plan/prompt/实现摘要写入 AGENTS.md 或 changelog；TDD；线性演练+交互式解释。
- **来源依据**："Cognitive Debt: When Velocity Exceeds Comprehension"讨论链（HN）；GitClear 纵向佐证（2021→2024 2.11 亿行：重构占比 25%→<10%、复制粘贴超代码移动为史上首次、churn 3.3%→5.7%→7.1%、提交内复制 +41%、块重复 +81%、跨文件调用 −35%）。
- **争议点**：认知债是"新问题"还是"高阶语言老问题的加速"——编译器是确定性翻译而 LLM 是概率生成，不完全可比。
- **证据级别：C**（概念）+**B**（GitClear 数据侧）。**采纳状态：新兴、争议较少（连支持者都承认缺流程化对策）**。

---

### D. 工具链规范

#### D1. MCP：`.mcp.json` project 作用域共享、密钥走 `${ENV}` 【广泛采纳，安全证据充分】

- **内容**：三作用域——local（默认，个人）/ **project（仓库根 `.mcp.json`，团队共享，禁止写密钥，用 `${ENV_VAR}` 展开含 HTTP headers 内）** / user（跨项目）。优先级 local > project > user，同名**整条替换不合并字段**。CI/非交互路径（`claude -p`/Agent SDK）**不弹审批直接加载**——须用 `disabledMcpjsonServers`/`--strict-mcp-config` 防御。
- **来源依据**：官方文档+多源复核一致。规模：官方 Registry 47,267 活跃 server（2026-10 API 直读）；GitHub topic 41,438 仓库；Stacklok 调查 45% 大型公司在生产运行。
- **安全实证（证据充分）**：NVD 累计 382 条 MCP 相关 CVE；1,847 个公开 server 审计 52% 废弃、仅 17% 生产级；Endor Labs 2,614 实现：82% 路径穿越、67% 代码注入 API；跨框架论文（12 框架×18 模型×45 场景）攻击成功率 22.9%；**rug pull**（WhatsApp MCP 复现，OWASP MCP03:2025）与**工具描述投毒**（Invariant Labs 2025-04，GitHub MCP server 实测一条恶意 issue 即外泄私有仓库名）。
- **配套约定（OWASP MCP Top 10+CSA 共识）**：工具描述当代码审计；pin 版本+tool 定义哈希基线比对；代理层运行时检查而非安装时扫描；企业 allowlist（Cursor/VS Code 均提供）。
- **跨客户端坑（日常最大故障源）**：VS Code `.vscode/mcp.json` 顶层是 `servers` 不是 `mcpServers`，写错**静默不加载**；Codex 用 TOML `[mcp_servers.*]`。
- **证据级别：A**。**采纳状态：广泛采纳**。

#### D2. Agent Skills（agentskills.io / SKILL.md） 【标准确立，生态爆发中】

- **内容**：目录+`SKILL.md`（frontmatter 仅 `name`+`description` 必填），渐进式披露三层（元数据~100 token→全文 3-4k→脚本按需）——对比 GitHub MCP server 工具定义 15-30k token。正文建议 ≤500 行。
- **来源依据**：2025-10-16 Claude 推出→2025-12-18 开放标准（OpenAI/Microsoft/GitHub 同日宣布支持）→2026-10-22 捐 AAIF。Anthropic 自报 70+ 平台、近百万公开 skill、2.8 亿安装（自报数，降级处理）；独立调研 Claude Code 生态约 21,699 个 skill。
- **证据级别：A（标准）/ B（规模自报）**。**采纳状态：广泛采纳、增长最快**。

#### D3. Agent Plugins 1.0：skills+mcp.json 打包为可移植插件 【新兴，格局未定】

- **内容**：`plugin.json` + `skills/` + `mcp.json`（显式 transport type）+反向域名扩展目录；单组件失效不拖垮整体。
- **来源依据**：Vercel 发起，AWS/Cursor/Microsoft/OpenAI 核心 TSC（Google 第六席），2026-08-06 公开；**独立治理、不在 AAIF**；**Anthropic 不在维护者列、Claude Code 不支持**（实务双发兼容）。已知瑕疵：站点标 v1.0 但仓库无 release tag、README 称 working draft。
- **局限**：`agents/`、`hooks/`、`commands`、`rules` **不属可移植范围**（v1 只覆盖 skills+MCP）——厂商锁定仍在。
- **证据级别：B**。**采纳状态：新兴（大厂推动但生态刚起步、Anthropic 缺席）**。

#### D4. Hooks 做硬执行：PreToolUse 拦截 + Stop 完成契约 【广泛采纳（Claude Code 生态）】

- **内容**：`.claude/settings.json` 配事件钩子；退出码 2=阻断并把 stderr 回灌 agent 自我修正；**PreToolUse**+保护脚本拦 `.env`/lockfile/migrations（须配 `permissions.deny` 的 `Edit(...)`，因 Bash 仍可改写文件）；**PostToolUse** 自动 prettier/eslint/test；**Stop**=`lint && typecheck && test` 全绿才放行（"完成契约"）。
- **来源依据**：官方文档+社区实践收敛。关键认知：hooks 是**确定性**的，与 CLAUDE.md 的"请尽量遵守"软约束互补——**必须拦的事永远给 hooks/CI，不给 prompt**。
- **盲区（安全要点）**：hook 脚本、本地 MCP server、plugin watcher、LSP **以宿主完整权限运行在沙箱外**，沙箱 Bash 隔离不覆盖它们。
- **证据级别：A（机制）/ C（效果）**。**采纳状态：广泛采纳**。

#### D5. git worktree 隔离并行 agent 【事实标准】

- **内容**：`claude --worktree <name>` 或 pnpm 官方"Git Worktrees for Multi-Agent Development"方案（bare repo+`enableGlobalVirtualStore` 符号链接 node_modules 近零开销；`.worktreeinclude` 携带 gitignored 的 `.env.local`；`.claude` 符号链接进所有 worktree 共享设置）。v2.1.222 起强制覆盖子 agent：阻断指向主检出的 Edit/Write/Bash 及 `git -C` 重定向。
- **盲区**：`cp`/shell 重定向写主检出不被拦；外部服务、凭证、端口、数据库、Bash"不再询问"批准记录（落在主检出 `settings.local.json` 对所有 worktree 生效）不隔离。
- **证据级别：B**。**采纳状态：广泛采纳（并行开发事实标准）**。

#### D6. CI 集成：机械门禁+branch protection 【广泛采纳，但渗透率低于名义】

- **内容**：push 触发 lint/typecheck/test/CodeQL/依赖审查→agent 读 check 结果自修→强制人审；Copilot 云 agent 用 `copilot-setup-steps.yml`（job 名必须精确匹配、只在默认分支生效、secrets 默认不注入沙箱）；GitHub Agentic Workflows（2026-10-28 GA，`.github/workflows/*.md` 自然语言+四层安全：只读默认→safe-outputs 声明式放行→secret 隔离→threat detection，官方定位"非 CI/CD 替代"）。
- **渗透率实证**：vibe-coded 仓库仅 43.6% 有 CI/CD 文件（对照流行项目 91.9%）；73.5% 的 AGENTS.md 写了测试/构建命令但**仅 10.6% 写了 secret 禁令**、3.7% 的规则写明违反检查命令——**"写了规范"与"规范可验证"差距巨大**。
- **证据级别：A（机制）/ B（渗透率有独立普查）**。**采纳状态：规范层面广泛采纳、执行层面不足**。

---

### E. 协作方式规范

#### E1. AGENTS.md 作为团队契约（替代口口相传） 【广泛采纳】

- **内容**：团队的规矩、惯例、做事标准写成 AI 能读的文件放固定位置——换工具、换同事、AI 产出都一致。维护纪律：随迭代同步更新、每季度审计、防 instruction bloat（可重用指引移到 skills 按需加载——Thoughtworks Radar 观察到的团队做法）。
- **来源依据**：同 A1 三份普查+官网+多源实践。74% 的 AGENTS.md 指令**未附理由**（arXiv 341,852 条陈述分析）——"只说怎么做不说为什么"是普遍弱点，理由缺失可能降低 agent 遵从质量（推断，未证实）。
- **证据级别：A**。**采纳状态：广泛采纳**。

#### E2. AI 贡献标注 【分歧大：提交侧禁、PR 侧要求】

- **内容**：现行惯例——commit trailer（`Co-Authored-By: Claude`）、分支前缀（`codex/`、`copilot/`）、标签（`ai-generated`）、PR 描述写工具/模型/自动化程度、AGENTS.md/CONTRIBUTING.md 写政策。
- **来源依据**：arXiv 普查发现**提交信息规则倾向"禁止"标注 AI，PR 规则倾向"要求"披露**——同一生态两套相反逻辑。29,624 仓库研究：仅 1.3% 有显式 AI 贡献政策，其中有政策者 59.7% 要求人审后才能提交、65.9% 要求某种披露、11.7% 实质禁令。
- **局限**：开发者普遍不在 commit 里披露（arXiv：AI 用了也不说）→标注统计系统性低估；主流开源项目（如 GCC 系）要求 human sign-off。
- **证据级别：B**。**采纳状态：新兴且分歧——尚无收敛标准**。

#### E3. 人类评审保留区 【实践共识】

- **内容**：auth/支付/删除/迁移/共享库/权限边界必须人审；Copilot Code Review 是 Comment 级（不算 required approval、不阻塞合并、官方自认会漏会错）。**独立审查上下文**：别让写代码的 agent 自己审自己的 diff。
- **警示数据**：25,264 个 agent PR 分析——88.7% 依赖单一人类评审者（责任高度集中）；114,134 Java PR 研究——agent PR 带测试概率比人 PR 高 9pp/百 PR、合并快得多（0.6h vs 9.7h）——**速度优势本身就是评审风险**。
- **证据级别：B**。**采纳状态：共识明确、执行依赖团队自律**。

---

### F. 质量保障规范

#### F1. 测试基线 【实证充分】

- **核心数据（arXiv 2611.38347，335 个自述 vibe-coded 仓库）**：
  - 52.8% 含测试（同规模对照组 57.0%，**差异不显著**——"vibe coding 本身导致少测试"不成立；真正差距在对标流行项目 88-94.6%）；
  - 趋势向好：2025 年 42.9% → 2026 年 57.4% → 2026 末 72.2%；
  - 测试引入早（48.6% 首个 commit 即有）、25% 的 commit 触碰测试文件；
  - 语言差：Go 76.9% / Rust 68.9% / Python 61.7% vs TypeScript 40% / JS 40% / HTML 20.8%。
- **关键警告**：**有测试 ≠ 测试好**。LLM 生成测试存在"确认实现"式测试、弱断言；alphaXiv 2609.09315：实际故障检测率往往**接近零**（测试预言无法捕捉错误行为）；提示感知的预言可提升（变异测试 FDR 1.0%→28.6%为最佳情形非均值）。
- **功能正确 ≠ 安全**：SUSVIBES（最佳 agent 功能正确率 61%，功能+安全双达标仅 10.5%）；LSCB（功能通过 73.6-91.3%，功能且安全仅 16.4-25.1%）。
- **证据级别：A**。**采纳状态：规范共识广泛、实际达标率是短板**。

#### F2. 安全规范（提示注入/供应链/secrets） 【证据充分】

- **提示注入（OWASP LLM01:2025）**：间接注入载体=网页/PDF/issue 文本/RAG 文档/代码注释；防御=不可信内容显式定界标记、最小权限（只读默认、分能力 token）、沙箱、高危动作人确认、CI 红队注入语料。OWASP 官方立场：**无万全预防**（指令与数据同 token 流），只能多层缓解+降权。
- **slopsquatting（依赖幻觉抢注）**：USENIX 级实证——约 19.7% 样本含幻觉包名、205,474 个唯一伪造名、**43% 的幻觉名重跑 10 次每次都出现**（可预测可抢注）；防御=新依赖校验正确 registry+发布者身份/包龄/维护者/仓库链接、锁文件+哈希+SBOM、**agent 引入全新包名须人审**、私有代理+allowlist、默认禁 install scripts。注意"名字不存在"检查无用（可能已被抢注）。
- **secrets**：GitGuardian 2026——公开 GitHub 2025 年新增 2,865 万个 secret（+34%）；**AI 辅助 commit 泄密率 3.2% vs 基线 1.5%（约 2 倍）**；AI 服务相关泄露 +81%；MCP 配置文件中发现 24,008 个 distinct secrets；10.4 万个公开 `.claude/settings.local.json` 中 1,122 个含真实凭证（gitleaks/TruffleHog 漏掉其中 19.2%）。防御=运行时注入+短时效凭证+push protection+**泄露即刻轮转（删 commit 无效）**+内部仓库同样扫描（内部硬编码概率是公开库 6 倍）。
- **证据级别：A**。**采纳状态：规范成熟（OWASP/CSA）、vibe-coded 项目实际执行率低（10.6% 写 secret 规则）**。

#### F3. 完成定义（Definition of Done） 【B 级共识】

- 机械门禁全绿（install/lint/typecheck/build/test）+branch protection（required checks+禁止直推 main）+测试质量要求（每行为至少一个真断言、覆盖空/极端/错误路径、反"镜像实现"测试）+安全扫描（SAST/SCA/secret/license）+新依赖人审+agent 溯源标注+人审保留区+发布证据（可复现 CI 日志/评审记录/SBOM/回滚方案）。
- Anthropic "裸跑 vs 配 Harness"实验（0%→100%，$9→$200）为**二手转述**，作论点引子不作因果结论。
- **证据级别：B**。**采纳状态：广泛采纳（原则），执行分层**。

---

## 三、方案对比

### 对比 1：指令文件方案

| 维度 | AGENTS.md | CLAUDE.md | .cursor/rules/*.mdc | copilot-instructions.md |
|---|---|---|---|---|
| 归属 | 厂商中立（AAIF） | Anthropic | Cursor | GitHub |
| 格式 | 自由 MD 无 schema | MD+@import | MD+YAML frontmatter | MD |
| 范围机制 | **就近优先**（最近目录赢） | 向上递归**拼接非覆盖** | 层级+glob 双维最细 | 仓库级；评审读 head 分支 |
| 预算 | Codex 截 32KiB | 建议 ≤200 行 | Always 总量 ≤~2k token | 无硬限 |
| 互操作 | 最大公约数 | Copilot 读根级；Codex/Cursor **不读** | 与 AGENTS.md 合并共存 | 与 AGENTS.md 并存 |
| 推荐姿势 | **唯一事实来源** | 一行 `@AGENTS.md` 指针 | 仅需 glob 精细化时用 | 可选一行指针 |

### 对比 2：SDD 框架

| 维度 | Spec Kit | BMAD | Kiro | OpenSpec | Taskmaster | 裸 plan 文件 |
|---|---|---|---|---|---|---|
| 路线 | 产物派 | 角色派 | IDE 原生 | 产物派 | 任务图 | 轻纪律 |
| 主打 | greenfield/合规 | 大型 greenfield | AWS 生态 | **brownfield 增量** | 长周期多会话 | 日常 |
| 绑定 | 工具无关 | 工具无关 | **绑 Kiro+Claude 系** | 工具无关 | CLI+MCP | 无 |
| 独立基准 | 80%/$3.33/44m | 82%/$4.23/55m | 82%/$2.35/41m | 84%/$2.71/36m | — | 72%/$2.43/29m |
| 主要代价 | 文档评审负担 | 学习 2 月+token 贵 | 锁定 | 生态小 | PRD 质量上限 | 无强制 |
| 安全环节 | constitution 可写 | **默认缺失** | hooks+TDD | — | — | 自理 |

### 对比 3：上下文注入机制

| 机制 | token 成本 | 确定性 | 适用 |
|---|---|---|---|
| AGENTS.md/CLAUDE.md | 全量常驻 | 软 | 每任务都需要的契约 |
| .claude/rules/ 带 paths | 按需 | 软 | 目录/语言级规范 |
| Agent Skills（渐进披露） | ~100 元数据/3-4k 全文 | 软 | 任务形态知识 |
| Cursor Agent Requested | 按需 | **不稳定** | 谨慎用 |
| 引用式链接（"改 X 前先读 docs/X.md"） | 真按需 | 软 | 主题细节 |
| **hooks/CI** | 零上下文 | **硬（确定性）** | 必须拦的事 |
| **@import** | **不省（全量展开）** | — | 只帮组织不帮减负 |

### 对比 4：两种总体路线（贯穿全报告的元对比）

| | 窄义 vibe coding（放手） | agentic engineering（工程化收编） |
|---|---|---|
| 验收 | "能跑" | 机械门禁+证据强度分级的人审 |
| 理论依据 | Karpathy 2025-02（自限周末项目） | Karpathy agentic engineering、Willison、GitHub Spec Kit |
| 实证 | 事故链：Replit 删库、Lovable RLS 10.3%、churn 翻倍 | Uvik +10pp 合并率（边缘）、GitClear 反面数据仍适用 |
| 2026 动向 | 与 agent 工程"合流"（Willison 偏差正常化自述） | 成为专业默认叙事 |

---

## 四、被忽略/未收敛的横切观察

1. **"写了"与"可验证"的鸿沟**是所有普查共同指向的最大执行落差：73.5% 写了命令、10.6% 写 secret 禁令、3.7% 写违反检查命令。
2. **速度本身就是风险**：agent PR 合并中位 0.6h vs 人 PR 9.7h；AI 产出速度超过审查速度的剪刀差是一切问题的结构根源（一天能认真读 200 行 diff 的审查者面对一天 2,000 行产出）。
3. **治理集中在三家基金会**（AAIF：AGENTS.md+MCP+Skills；Agent Plugins 独立 TSC）但 **Anthropic 缺席 Agent Plugins**、Claude Code 不支持——"统一"与"分裂"同步发生。
4. **评测基准缺失**：所有"框架 A 比 B 好"的说法都无独立复现；Uvik 是唯一对照实验且自承噪声边缘。
5. **星数口径混乱**：各聚合站快照差 ±5-10%，Spec Kit 星数两个来源差 3 倍（43.7k vs 143k）——**本报告不使用星数排名**。

---

## 五、待确认的问题清单（需你拍板或补充信息）

1. **口径选择**：你所说"VibeCoding 项目建设"指窄义（不审代码的放手流）还是 agentic engineering（工程化）？后续所有规范取舍依赖此定义。
2. **目标场景**：个人原型 / 小团队产品 / 企业级生产？三档对应的 SDD 深度完全不同（Uvik 数据显示小任务上框架是纯负担）。
3. **工具栈**：主力 agent 是 Claude Code、Codex、Cursor 还是多云？决定指令文件架构（AGENTS.md 指针模式 vs 双文件）与 MCP 配置方言（`servers` vs `mcpServers`）。
4. **团队规模与评审带宽**：单人还是多人？评审带宽决定"短分支+高频合并"是否可行、AI 标注政策松紧。
5. **现有存量**：greenfield 还是 brownfield？brownfield 强烈指向 OpenSpec 式 delta spec 而非 Spec Kit 全套。
6. **合规要求**：是否受监管（医疗/金融）？若是，spec-anchored+审计溯源（constitution/presets）权重上调。
7. **安全底线**：你能接受的 agent 权限边界？secrets 是否有轮转能力？MCP server 是否愿意走企业 allowlist？
8. **AI 标注政策**：提交禁标注、PR 要求披露、还是完全不管？（社区两套相反逻辑并存，无收敛标准。）

---

## 六、供进一步讨论的议题

### 议题 1：逐行审阅在 2026 年还站得住吗？（最大争议）
Willison 自述"不再审查生产代码的每一行"（偏差正常化）vs Lemmer-Webber"理解掉队→需要 LLM 解释自己的代码→循环闭合"。中间道路=kurohsu"依证据强度分级审查"（低风险改动抽样审、高风险区全审）。**讨论点**：你的项目里哪些区域可以降级审查、哪些永远不能？分级依据是什么（风险矩阵？churn 率？）。

### 议题 2：SDD 的 +10 个百分点值不值 1.5 倍耗时？
Uvik 独立基准：质量提升边缘、成本打平、速度更慢。Böckeler"大锤敲核桃"批评成立的前提是任务小。**讨论点**：是否存在任务规模/风险阈值函数，低于阈值走裸 vibe+门禁、高于走 SDD？阈值怎么定？

### 议题 3：DRY 的死亡与"隔离舱"
GitClear 说克隆激增是结构性退化；多 agent 并行实践者说适度重复是降低合并冲突的务实选择。**讨论点**：DRY 在 agent 并行场景该放松到什么程度？放松的止损线（如"共享内核白名单"）怎么设？

### 议题 4：AGENTS.md 会成为下一个 README 还是被 skills 吞掉？
Thoughtworks 观察到 instruction bloat→把可重用指引移到 skills 按需加载。**讨论点**：AGENTS.md 的稳态形态是"导航索引+硬命令"（Robust-IO 式约束分层），还是被 Agent Skills 渐进披露取代大部分内容？

### 议题 5：AI 贡献标注的收敛方向
提交侧禁、PR 侧要求的两套相反逻辑+1.3% 政策渗透率。**讨论点**：标注的目的是审计（要机器可读 trailer）、信任（要 PR 级披露）还是责任（要 human sign-off）？目的不同答案不同。

### 议题 6：安全责任在 prompt 还是在架构？
OWASP 结论：提示注入无万全预防，只能降权+多层。但 22.9% 实验矩阵攻击成功率+MCP 52% 废弃率 vs agent 生态暴增。**讨论点**：是否应把"agent 可触达的系统"默认按不可信边界设计（网络隔离/只读凭证/写操作全部人确认）？

### 议题 7：认知债怎么"还"？
所有数据（重构 25%→10%、跨文件调用 −35%）都指向"没人理解代码"。对策选项：TDD、仓库化决策日志、交互式解释训练、或接受"团队不再理解全部代码"的新常态。**讨论点**：哪些对策在你的场景可行？认知债的记账方式（谁负责标记"这坨没人懂"）？

### 议题 8：Anthropic 缺席 Agent Plugins 意味着什么？
MCP/Skills/AGENTS.md 归 AAIF 中立化，但打包标准由竞对 TSC 把持、Claude Code 不支持。**讨论点**：多 agent 工具团队是否需要现在就做"双发兼容"（plugin.json+旧版 .claude-plugin），还是等 12 个月让格局明朗？

---

## 七、附：本报告的证据源与可信度速查

| 类别 | 代表来源 | 可信度处理 |
|---|---|---|
| 官方规范 | agents.md、agentskills.io、Claude Code/Cursor/VS Code 文档、OWASP、Agent Plugins | 一手，A 级 |
| 独立实证 | arXiv 2611.38347（测试）、arXiv 2602.00180（spec 分级）、Uvik 基准、GitClear、GitGuardian、CodeRabbit、Stracklok、Stride/GitHub Ranking/昱拓三份普查 | B-A 级（注意口径） |
| 权威评论 | Simon Willison、martinfowler.com（Böckeler）、Thoughtworks Radar、Karpathy 本人居 | B 级（观点有一手出处） |
| 社区实践 | PLANNING/TASK 模式、隔离舱、worktree 惯例、Cursor rules 配比 | C 级（多源收敛加分） |
| 厂商自述 | Lovable 66 亿估值、Anthropic harness 0→100%、Tessl、BMAD 案例、AWS 3 人 3 周 | D 级（利益相关，只作线索） |
| 已排除 | "AGENTS.md 五大 Section"讹传、"95% 代码=vibe coding"误读、"aghcc/pnpm gh cc"（查无此约定）、"40-62% AI 代码含漏洞"（口径未公开） | 不采用 |

> 数据时点说明：星数与统计为 2026-08~11 各来源快照（不同时点，勿跨表精确比较）；工具版本迭代极快，部署前以当期官方文档为准。
