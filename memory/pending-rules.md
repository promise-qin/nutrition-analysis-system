# 渐进式规范与任务待办登记处（pending-rules.md）

> 用途：实战中发现、尚未写入规范体系的要求与**任务待办**的登记处（双区）——防丢（发现即记）防碎（批量定稿）。任务待办区=行动类/里程碑类待办的归属地（悬空待办根治，ADR 001 增补八）。
> **三步循环**（规范区适用）：①发现→暂存区记一行（日期+要求+建议落位）②分流→按判据三问定落位，拿不准标 `[需讨论]` ③定稿→批量节奏（主线阶段节点或累积≥5 条），写入时按 CODEBUDDY §4.5 核对关联文件，定稿行移至归档区。
> **判据三问**：违反后果（红线/质量/风格）？可判定性（二元可判→考虑 deny/ask；需判断→指令层）？作用范围（全局→coding-discipline；端级→端级 agent-requested 规则；项目事实→CODEBUDDY.md）？
> 分界口诀：要 agent 每次做/禁做→规范要求（规则/宪法/CODEBUDDY）；仅记录知识供查阅→文档（docs/）。

## 任务待办区

<!-- 格式：- YYYY-MM-DD 事项 —— 责任方/触发条件 + 完成标准（完成后勾选并移归档区） -->
- [ ] 2026-12-03 新会话验证三件事：①改治理文件看 SYNC-DUTY 注入 ②随便 commit 看 [commit_gate] 输出（门禁真武装） ③SessionStart 看治理待办行——责任方：用户（新会话）；完成标准：验证结论回填 docs/context-injection.md §八.1
- [ ] 2026-12-03 HARD_BLOCK 翻转：Stop/commit 门禁零误报观察一个会话后置 true —— 责任方：用户；完成标准：checks/doc_consistency.js 头部开关置 true 并 commit
- [ ] 2026-12-03 npx 终端网络验证：用户本机跑 node checks/run_all.js 确认引擎 1（agentsmd-lint）可用或确认降级 —— 责任方：用户；完成标准：结论记入 ADR 001 增补七待办行
- [ ] 2026-12-03 下一里程碑：需求因果链（CODEBUDDY §1 / constitution Identity）→ ADR 002 技术栈 → 000-scaffolding —— 责任方：用户+agent；完成标准：001 spec 过评审门

## 暂存区

<!-- 格式：- YYYY-MM-DD 要求描述 —— 建议落位：xxx -->
- 2026-12-03 doc-map 代码级触发映射（源码 glob→治理文档映射，PR 改码未触文档时提醒）—— 建议落位：checks/ 脚本+配置；触发条件：ADR 002 技术栈落地（有源码 glob 可映射）
- 2026-12-03 agentsmd/ctxtruth 深度引入重评估（manifest/命令校验强项）—— 建议落位：run_all 引擎 1 升级；触发条件：package.json/pyproject 落地（走依赖人审，npx 升级为锁定 devDependency）

## 需讨论区

<!-- 跨类别/需要用户拍板的：- YYYY-MM-DD 要求描述 —— 疑问点 -->
- 2026-12-03 AI 贡献标注政策（commit trailer / PR 披露 / human sign-off）—— 疑问点：单人本地仓库暂无 PR 流程，是否定标、何时定标（研究报告议题 5：社区两套相反逻辑并存，无收敛标准）

## 已定稿归档区

<!-- 格式：- YYYY-MM-DD 要求 → 落位 —— commit 短哈希 -->
- 2026-12-03 不确定时先检索后提问（含先问后动、成熟优先语义）→ coding-discipline 补充准则第 8 条 —— 3bd0b30
