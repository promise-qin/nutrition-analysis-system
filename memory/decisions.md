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
