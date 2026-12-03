# 术语表（glossary.md）

> 项目术语与"勿与 X 混淆"栏（防口径漂移——同一词两义是规则冲突的常见源头）。
> 格式：术语 | 定义 | 勿混淆

<!-- 示例（正式使用时删除）：
| 术语 | 定义 | 勿混淆 |
| SDD | Spec-Driven Development，规格驱动开发（本项目指 specs/ 四相位全链） | 泛指任何"先写文档"的做法 |
-->

| 术语 | 定义 | 勿混淆 |
|---|---|---|
| VibeCoding（窄义） | Karpathy 2025-02 原义：LLM 写码不审阅、"能跑"即验收，仅适用于一次性周末项目 | 与本项目的 agentic engineering 路线（审阅+门禁）相反 |
| VibeCoding（宽义） | 大众口径：任何自然语言提示生成软件（Collins 2025 年度词） | 工程上无意义口径，报告统计中需剔除 |
| agentic engineering | 人管规格/验收+agent 实现+监督（Karpathy 2026 周年口径）；本项目走的路线 | 不等于"不审代码"的窄义 vibe coding |
| SDD | Spec-Driven Development：specs/ 四相位全链（specify→plan→tasks→implement） | 泛指任何"先写文档"；BMAD 等角色派是另一路线 |
| ADR | 架构决策记录（docs/decisions/NNN-*.md），记录"为什么" | memory/decisions.md 是轻量流水，非正式 ADR |
| 漂移（drift） | 空间错位：文档/spec 说 A、实态做 B，可被引用检查机械检出 | 腐化（rot）是时间失效（文字没错但假设已过时），需人工复审（C4 新鲜度是弱代理） |
| 软送达 / 硬门禁 | 软送达=hook 注入文本（程序保证必达、内容靠模型遵循）；硬门禁=exit 2/deny 物理阻断 | 软送达非"强制"；prompt 提醒非"送达"（会被稀释） |
| AAIF | Agentic AI Foundation（Linux Foundation 下），托管 AGENTS.md、MCP、Agent Skills 三大开放标准 | 非单一厂商标准；Agent Plugins 不在 AAIF（独立 TSC） |
| SKILL.md 渐进披露 | 三层加载：元数据~100 token 常驻→正文按需（<5k 词）→references 无限制 | 非"全文常驻"；与 always 规则的全文注入相反 |
