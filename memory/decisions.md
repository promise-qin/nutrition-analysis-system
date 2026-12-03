# 决策流水（decisions.md）

> 轻量决策日志：一句话决策 + 理由 + 指向（ADR/spec/commit）。
> 分工：正式架构决策（选型/结构、需对比与结论）→ docs/decisions/ 的 ADR；本文件只记不值得开 ADR 的小决策与 ADR 的一行索引。
> 格式：`- YYYY-MM-DD 决策 —— 理由（→ ADR-NNN / spec-NNN / commit）`

<!-- 示例行（正式使用时删除）：
- 2026-12-03 CODEBUDDY.md 为源而非 AGENTS.md —— 单工具现状+切换成本低（→ ADR-001）
-->

- 2026-12-03 中文文件名改 ASCII + 命名规范成文 —— quotepath 乱码/NFD-NFC/agent glob 跨平台风险，业界共识"中文进内容不进路径"（→ 本次结构评审 commit）
- 2026-12-03 引入 .gitattributes/.editorconfig —— 上轮 commit 实测每文件 10 行 LF/CRLF warning，行尾治理需仓库级配置（→ 同一 commit）
