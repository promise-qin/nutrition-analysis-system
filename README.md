# 膳食营养分析系统

三端互通（Web / Windows 桌面联网+离线 / 移动端）的膳食营养分析软件。以 VibeCoding（agentic engineering）方式开发，SDD 全链流程，主力工具 CodeBuddy。

> **last_reviewed: 2026-12-28（004 spec 评审门档）**（活文档集统一要求，C4 守护；改内容时同步更新——本次：003-frontend-base 归档联动（archive 行+GOV-FACTS）+编号改写五处漏改修正（open-facts/pending-rules/planning/GOV-FACTS+render_facts 生成器/nutrition README——data-source 闸门触发行改指 005）；上一轮 2026-12-26 公开窗口+漂移治理档；再上一轮 000 归档联动）

远程：`https://github.com/promise-qin/nutrition-analysis-system`（**公开窗口中**——2026-12-26 由私有转公开：动机=公共仓 CI 全量配额+作品集价值，决策见 [memory/decisions.md](memory/decisions.md)；项目结束时改回私有，承诺挂 open-facts `repo-visibility`；HTTPS + Git Credential Manager 认证）

## 规范结构

```
CODEBUDDY.md              # AI 主事实源（每次对话自动加载）
constitution.md           # 项目宪法（SDD 相位前读）
.codebuddy/
  rules/                  # 3 条 always 纪律 + agent-requested 端级/流程规范
  skills/                 # 流程型能力包（session-close 收尾交接）
  hooks/ + settings.json  # 双注入 hook + 信号层（SYNC-DUTY/治理待办）+ Stop 完成契约 + PreToolUse 门禁（git 操作 commit_gate + 自保护 self_guard）
specs/                    # SDD 活工件（每功能 NNN-目录，完成后归档 docs/archive/specs/）
plans/                    # 轻量计划（小任务双轨）
checks/                   # 可机械验证检查脚本（doc_consistency.js + commit 门禁联动）
server/                   # 后端工程（芋道精简版 subtree vendored，溯源见 server/UPSTREAM.md；T3 首建已过、T6 契约黄金文件已落、T10 后端 lint 已落（Spotless+Checkstyle，白名单仅自建代码，style/checkstyle.xml））
web/                      # 前端工程（Vite + Vue 3 + Element Plus，yudao-ui-admin-vue3 基座 vendored 2026-12-25——ADR 004 基础设施零自研；溯源见 web/UPSTREAM.md；pnpm 走 corepack+npmmirror 通道）
memory/                   # 仓库级知识流水（决策/踩坑/术语/挂起事实，6 文件）
docker-compose.yml        # 本地开发环境（mysql:8.4 + redis:7.4，非默认端口 13306/16379）
.env.example              # 本地环境变量模板（MYSQL_ROOT_PASSWORD 等，复制为 .env 使用）
.gitleaksignore           # gitleaks 白名单（vendored 上游演示密钥误报，行级豁免判读记录）
.github/                  # CI 工作流（治理检查/自审/秘密扫描）+ Dependabot + SECURITY/CODEOWNERS + PR 模板
docs/
  decisions/              # ADR 架构决策记录
  research/               # 调研报告（VibeCoding 规范研究等）
  prd.md                  # B 端产品需求文档（功能全景 PRD）
  ecosystem-index.md      # 生态资源索引（带评估结论，C4 新鲜度监控）
  archive/specs/          # 已完成功能 spec 归档（000-scaffolding 2026-12-26 / 001-admin-console 2026-12-18 / 002-ui-design 2026-12-23 / 003-frontend-base 2026-12-28）
temp/                     # 一次性产物（收尾即删，gitignore）
```

结构决策依据见 [docs/decisions/001-project-structure.md](docs/decisions/001-project-structure.md)；各目录职责与上下文自动注入机制详见 [docs/context-injection.md](docs/context-injection.md)。

## 当前状态

<!-- BEGIN:GOV-FACTS -->
- 治理资产：规则 9 个（3 always + 6 agent-requested）；hook 事件 5 个；checks 脚本 7 个；memory 文件 6 个
- 能力实态：双注入（SESSION-CONTEXT/CORE-REMINDER）+ 信号（SYNC-DUTY）+ 门禁（PreToolUse git 操作/自保护 self_guard + Stop 收尾，HARD_BLOCK=true 阻断）
- 检查链：node checks/run_all.js（成熟引擎 agentsmd-lint + 自研 doc_consistency C1-C13 + design.md lint DESIGN.md）
- spec 相位（结构化扫描 specs/*/spec.md Status 头）：004-prod-hygiene=Approved
- 已实建：000-scaffolding 脚手架（T1-T19 全收口，2026-12-26 归档 docs/archive/specs/）+ 001-admin-console 管理端基础（T1-T13 全收口，2026-12-18 归档 docs/archive/specs/）+ 002-ui-design 整体 UI 设计（T001-T011 全收口，2026-12-23 归档 docs/archive/specs/——令牌/DESIGN.md 防线/布局/登录页 v8/i18n 工具链落地）+ 003-frontend-base 前端基座（yudao-ui-admin-vue3 vendored，ADR 004）；待定：营养数据源技术决策（[fact:data-source]，specs/005 营养口径底座 data-model 相位前——顺延三轮，2026-12-28 004 让位生产化清理）；技术栈已定（ADR 002）
<!-- END:GOV-FACTS -->

> 标记块内容由 checks/render_facts.js 从结构化事实生成（C5 货币性检查守护——改了事实忘改文档会被 commit 门禁拦）。

## 开发流程

- 功能级：走 `specs/` SDD 相位（specify→plan→tasks→implement），见 `.codebuddy/rules/sdd-workflow.md`
- 小任务：走 `plans/` 轻量计划
- 纪律：编码四原则 / 测试 verify 先行 / 安全红线（三条 always 规则自动生效）
- CI：push/PR 触发 GitHub Actions 四类机器检查（治理/自审/秘密扫描/依赖）+ backend/frontend 双构建 job（mvn verify 含契约断言与 lint / pnpm gen:api→typecheck/lint/build，T12/T13）；永久免费档口径下远程为红绿可见，合并强制靠本地门禁（ADR 003 增补一）
