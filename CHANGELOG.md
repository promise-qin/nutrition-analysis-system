# 变更日志

## [Unreleased]

### Added
- 项目规范结构骨架：CODEBUDDY.md、constitution.md、.codebuddy/rules（3 always + 5 agent-requested）、specs/plans/checks/docs 体系、hooks 占位（2026-12-02）
- ADR 001：项目规范结构选型
- docs/research：VibeCoding 规范与最佳实践研究报告（前期调研成果归档）

## [Unreleased] — 2026-12-03 治理层演进

### Added
- constitution.md：项目宪法（MUST/SHOULD/MAY 分级、Must Never 防注入层、版本治理头）
- 双注入 hook：SessionStart（inject_context.js）+ UserPromptSubmit（remind_core.js）软送达规范摘录
- permissions 硬化：deny 7 条（.env/secrets 读取、force push、rm -rf、Edit .git/.codebuddy）+ ask 3 条（install 类新依赖人审）
- memory/ 知识层：decisions / pitfalls / glossary / pending-rules（渐进式规范机制）
- specs/_templates/ 三件套（spec/plan/tasks）+ sdd-workflow 规则定稿
- coding-discipline 补充准则第 8 条：不确定时先检索后提问

### Fixed
- 文档同步失效堵漏：注入说明文档大修至实态（此前陈旧 5 轮，ADR 001 增补四）
- memory/README 文件清单补 pending-rules.md（同步义务第 3 次漏的存量修复）
- .gitignore 修正：temp/* + !temp/.gitkeep（原 temp/ 连 .gitkeep 一并忽略，fresh clone 缺目录）

### Added — 漂移根治（ADR 001 增补五）
- checks/doc_consistency.js：文档一致性检查（C1 死路径/C2 清单一致性/C3 关键声明/C4 新鲜度），零依赖
- Stop hook 完成契约（文档维度）：会话收尾自动检查治理文档漂移，观察期 warn-only，零误报后 HARD_BLOCK 阻断

### Added — 结构评审落地（P2/P4）
- .gitattributes（* text=auto eol=lf + binary 声明）+ .editorconfig（utf-8/lf/2 空格/md 例外）：行尾与编码仓库级治理
- 命名规范成文（CODEBUDDY.md §5）：kebab-case/ASCII 路径/NNN 编号/工具名大写/checks 脚本小写下划线例外

### Changed — 结构评审落地（P1）
- 中文文件名改 ASCII：docs/项目结构与上下文注入说明.md → docs/context-injection.md；docs/research/VibeCoding规范与最佳实践研究报告.md → docs/research/vibecoding-research.md（引用已全同步）

### Fixed — 结构评审落地（P3）
- checks/README.md"桳面端"错别字；memory/pending-rules.md 定稿条目占位回填（3bd0b30）
