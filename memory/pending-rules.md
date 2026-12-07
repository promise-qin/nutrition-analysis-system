# 渐进式规范与任务待办登记处（pending-rules.md）

> 用途：实战中发现、尚未写入规范体系的要求与**任务待办**的登记处（双区）——防丢（发现即记）防碎（批量定稿）。任务待办区=行动类/里程碑类待办的归属地（悬空待办根治，ADR 001 增补八）。
> **三步循环**（规范区适用）：①发现→暂存区记一行（日期+要求+建议落位）②分流→按判据三问定落位，拿不准标 `[需讨论]` ③定稿→批量节奏（主线阶段节点或累积≥5 条），写入时按 CODEBUDDY §4.5 核对关联文件，定稿行移至归档区。
> **判据三问**：违反后果（红线/质量/风格）？可判定性（二元可判→考虑 deny/ask；需判断→指令层）？作用范围（全局→coding-discipline；端级→端级 agent-requested 规则；项目事实→CODEBUDDY.md）？
> 分界口诀：要 agent 每次做/禁做→规范要求（规则/宪法/CODEBUDDY）；仅记录知识供查阅→文档（docs/）。

## 任务待办区

<!-- 格式：- YYYY-MM-DD 事项 —— 责任方/触发条件 + 完成标准（完成后勾选并移归档区） -->
- [ ] 2026-12-07 `GIT_ENFORCE` 翻 deny（`.codebuddy/hooks/commit_gate.js`） —— 背景：push main / main 上 merge / main 上 wip 三条规则自 `22e037d` 引入后处于观察期，仅经历 PR #1（push 特性分支放行）与 PR #2 两次流程；`MSG_ENFORCE` 已于 `f8f3cdc` 翻 deny —— 责任方：agent；触发条件：观察期累计零误报且再完成 2 个 PR 周期（PR #2、#3）；完成标准：红绿验证三条 deny 分支可达 + 合规 push 放行，改 `GIT_ENFORCE=true`，CHANGELOG/decisions 记录；- [ ] 2026-12-07 commit_gate 崩溃安全 catch 改可观测 —— 背景：PR #5 合并前复核发现 isForce 未定义抛 ReferenceError 被最外层 catch 吞掉，13 例 push main 静默全 pass（pitfalls 2026-12-07 条）；现 catch 输出 [commit_gate] ERROR 但测试断言不看 stderr，故障仍不可观测 —— 责任方：agent；触发条件：与 GIT_ENFORCE 翻 deny 同一 PR（红绿须加 stderr 无 ERROR 断言）；完成标准：catch 输出含原因的诊断行保留 exit 0 语义（不阻塞工作流），测试断言 stderr 不含 [commit_gate] ERROR，CHANGELOG/decisions 记录
若期间出现任何误报→不翻、pitfalls 登记。**前置依赖**：下列 `wip` 词表条须先解决，否则"main 上 wip"规则永远到不了（wip 提交先被消息门禁拒）；翻 deny 时红绿用例须逐条对照 ADR 003 决策 4 表格枚举，并含链式/`-c` 包装形态（PR #3 已堵检测，deny 档位下需确认 warn→deny 同样穿透包装）
- [ ] 2026-12-07 `COMMIT_RE` type 词表补 `wip`（`.codebuddy/hooks/commit_gate.js`） —— 背景：ADR 003 决策 2 允许 `wip(scope): ...` 存档点（仅特性分支），但词表只有 feat…revert，`MSG_ENFORCE=true` 后任何 wip 提交都被消息门禁拒——规范允许、门禁禁止，ADR 003 该规则自 `f8f3cdc` 起成死条文（PR #3 回归探针发现，与"句末句号"条方向相反的同构失效）—— 责任方：agent+用户（确认 wip 格式）；触发条件：下次触碰 commit_gate 或首个需要存档点的长任务；完成标准：词表加 `wip`，红绿验证 `wip(hooks): x` 在特性分支放行、在 main 上走 wip 规则（当前 warn），CHANGELOG/decisions 记录，ADR 003 决策 2 与门禁表对齐
- [ ] 2026-12-04 下一里程碑：营养数据源技术决策（切片 0 前置）→ 000-scaffolding spec —— 责任方：用户+agent；完成标准：数据源技术决策回填规划文档 §7，000-scaffolding spec 过评审门（ADR 002 已定案、PRD 1.0 已定稿）
- [ ] 2026-12-07 Edit(.codebuddy/**) 自保护改走 PreToolUse hook —— 背景：settings.json permissions.deny 两次独立实测未拦截 Edit 工具（settings.json matcher 临时实验 + safety.md 临时标记）；官方文档核实（2026-12-07）：IDE 5.0 权限控制在"安全中心"（按路径设 modify deny，下一轮生效），settings.json permissions 为 CLI 式语法——"配置放错执行层"为待验证根因假设；hooks 明确支持 PreToolUse matcher "Write|Edit" + tool_input.file_path + permissionDecision deny（官方有此代码模式）—— 责任方：agent；触发条件：本条批准后（可与"端级规则正文填充+hooks 实装"合并做，或先行）；完成标准：hook 落地并红绿验证（改 .codebuddy/** 被 deny、改业务文件放行），新会话验证触发，结论回填 ADR 001 增补三"现状"行；settings.json 无效 deny 规则届时一并处置
- [ ] 2026-12-04 小程序扫码看报告功能点级方案 —— 责任方：用户+agent（含法务确认）；触发条件：切片 3 设计时；完成标准：鉴权方案（手机号归属校验+短时 token，可选人脸核身）、医疗类目资质路径（机构主体或合作医院持证）、独立同意文案、访问审计设计定稿，回填 docs/prd.md §7-2
- [ ] 2026-12-04 营养数据源技术决策 —— 责任方：用户+agent；触发条件：切片 0 数据模型 schema 定稿前（不可拖到配餐/食谱模块——建模直接依赖数据源字段结构）；完成标准：确定开发期占位数据（USDA CC0 或自录，公众平台数据"不得商用"不进开发环境）+ 目标数据源（第 6 版/2002 版/NutriData）字段结构与成分表 6 位编码/可食部/营养素项集的映射关系，结论回填 docs/research/nutrition-system-planning.md §7
- [ ] 2026-12-04 小程序双端扩展架构讨论 —— 责任方：用户+agent；触发条件：支付宝端需求量大或小程序功能丰富时（用户 2026-12-04 明示）；完成标准：详细讨论小程序架构选择（维持原生双写 vs 迁 Taro 一套多端）+支付宝合规路径（医疗服务平台邀约制/增值电信许可证）+迁 Taro 的重构成本评估，结论更新 ADR 002 决策 7 与 PRD FR-08-05
- [ ] 2026-12-04 体成分程序厂商接口形态确认 —— 责任方：用户（向厂商确认）+agent（方案设计）；触发条件：切片 1（通用核心闭环）前或首个体成分仪对接需求时；完成标准：确认接口形态（REST API/SDK dll/数据库/OEM 嵌入；"连接打开其界面进行控制"的可行性取决于厂商开放度），确定集成方案（含 .dll-only 情形的小型 C# 适配垫片），结论回填 docs/prd.md FR-14-03 与 ADR 002 后果⑤
- [ ] 2026-12-04 端级规则正文填充+hooks 实装 —— 责任方：agent；触发条件：000-scaffolding 脚手架实建时；完成标准：frontend-web/desktop/mobile 三规则正文以真实命令/真实代码模式填充（防幽灵命令）；PreToolUse/Stop 生产级 hook 实装；CODEBUDDY §3 构建命令回填
- [ ] 2026-12-04 营养数据商用授权谈判 —— 责任方：用户（商务主导）+agent（资料支持）；触发条件：产品可演示（切片 1 完成）或首个潜在客户出现（谈判需要筹码，过早谈周期长、条件差）；完成标准：授权路径落地或确认 USDA CC0 兜底为正式方案，结论回填规划文档 §7 并更新 PRD FR-06-01 数据来源表述

## 暂存区

<!-- 格式：- YYYY-MM-DD 要求描述 —— 建议落位：xxx -->
- 2026-12-07 破坏性 git 操作前三步纪律（`git status --short` 列全集 → 全部复制到 temp/ → `cmp` 逐文件校验 → 再操作；拆分提交优先"从 HEAD 构造中间态+备份最终版"而非 stash）—— 建议落位：coding-discipline 已知陷阱一行（违反后果=数据丢失属质量/红线级；可判定=操作前三步二元可判；范围=全局）；来源 pitfalls 2026-12-07 两次数据险情；定稿时核对 CODEBUDDY §5 禁止项与 ADR 003 是否需引用
- 2026-12-03 doc-map 代码级触发映射（源码 glob→治理文档映射，PR 改码未触文档时提醒）—— 建议落位：checks/ 脚本+配置；触发条件：ADR 002 技术栈落地（有源码 glob 可映射）
- 2026-12-03 agentsmd/ctxtruth 深度引入重评估（manifest/命令校验强项）—— 建议落位：run_all 引擎 1 升级；触发条件：package.json/pyproject 落地（走依赖人审，npx 升级为锁定 devDependency）

## 需讨论区

<!-- 跨类别/需要用户拍板的：- YYYY-MM-DD 要求描述 —— 疑问点 -->
（空）

## 已定稿归档区

<!-- 格式：- YYYY-MM-DD 要求 → 落位 —— commit 短哈希 -->
- [x] 2026-12-07 Git Data API 后备推送脚本化 —— 落位 checks/github_api_push.js（PR #5）—— 满足完成标准全部条款：-f 撞 32K 上限改 --input、force=false 确认 ff、与第 10 条关系（API 通道非 git 包装，门禁另识别）、红绿（E2E 双验 + 门禁 38/38）。触发条件达成当日（github.com 连续冷 20 分钟+，预热三轮超时）即实施
- [x] 2026-12-03 HARD_BLOCK 翻转：Stop/commit 门禁进阻断档（含 commit_gate 开关读取源回归修复）—— 观察期零误报收束，置 true 并 commit —— 本 commit
- [x] 2026-12-04 ADR 002 技术栈拍板 → docs/decisions/002-tech-stack.md 落盘（芋道 Java+MySQL / React+antd 6 / Electron / 原生小程序 / OpenAPI 契约同步 / 双工程结构；同步引擎自研简化版细节留 000-scaffolding spec）+ constitution v1.1.0 Tech Stack 填充、LAST_AMENDED_DATE 更新 —— 本 commit（12-04 成果批）
- 2026-12-07 AI 贡献标注政策定稿（原需讨论区条目）：agent 参与的 commit 加 Co-authored-by: CodeBuddy (<model>) <codebuddy@users.noreply.github.com>，人类始终 author —— 业界共识（Claude Code/Codex/Copilot 均默认 trailer；shaka-packager/ScubaGear 明文要求），CodeBuddy 无自动机制故靠 CODEBUDDY §5 规则保证；邮箱为自定 noreply（官方未公布），不关联任何账号 → CODEBUDDY §5 commit 规范 —— 本 commit
- 2026-12-03 不确定时先检索后提问（含先问后动、成熟优先语义）→ coding-discipline 补充准则第 8 条 —— 3bd0b30
- 2026-12-04 npx 终端网络验证完成：agent 沙箱内 node checks/run_all.js 实跑——引擎 1 agentsmd-lint v0.1.2 正常输出（评分 75/B，无降级警告，网络可用）→ 结论已回填 ADR 001 增补七"已知局限" —— 本地实测（未 commit）
- 2026-12-04 新会话验证三件事完成：①SYNC-DUTY 注入多次实证 ②commit 门禁磁盘探针终判（PreToolUse 已接线，stderr 不可见属官方语义）③SessionStart 治理待办行实测输出正确 → 结论回填 docs/context-injection.md §八.1 —— 本地实测（未 commit）
- 2026-12-04 PreToolUse 门禁接线终判完成（磁盘探针法）：pretool_probe.log 4 条 matcher-hit 证实事件每次 Bash 调用真实送达，"未触发"结论推翻；根因=exit 1 的 stderr 按官方退出码语义不传给模型（观察期警告仅 IDE 侧可见），门禁检查链真实在跑，HARD_BLOCK=true 后 stdout JSON deny 对模型可见 → 结论回填注入说明 §八.1 + ADR 001 增补七已知局限 + pitfalls 实证补记 —— 本地实测（未 commit）
