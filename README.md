# 膳食营养分析系统

三端互通（Web / Windows 桌面联网+离线 / 移动端）的膳食营养分析软件。以 VibeCoding（agentic engineering）方式开发，SDD 全链流程，主力工具 CodeBuddy。

## 规范结构

```
CODEBUDDY.md              # AI 主事实源（每次对话自动加载）
constitution.md           # 项目宪法（SDD 相位前读）
.codebuddy/
  rules/                  # 3 条 always 纪律 + agent-requested 端级/流程规范
  skills/                 # 流程型能力包（预留）
  hooks/ + settings.json  # 双注入 hook + 信号层（SYNC-DUTY/治理待办）+ Stop 完成契约 + PreToolUse commit 门禁
specs/                    # SDD 活工件（每功能 NNN-目录，完成后归档 docs/archive/specs/）
plans/                    # 轻量计划（小任务双轨）
checks/                   # 可机械验证检查脚本（doc_consistency.js + commit 门禁联动）
docs/
  decisions/              # ADR 架构决策记录
  research/               # 调研报告（VibeCoding 规范研究等）
  ecosystem-index.md      # 生态资源索引（带评估结论，C4 新鲜度监控）
  archive/specs/          # 已完成功能 spec 归档
temp/                     # 一次性产物（收尾即删，gitignore）
```

结构决策依据见 [docs/decisions/001-project-structure.md](docs/decisions/001-project-structure.md)；各目录职责与上下文自动注入机制详见 [docs/context-injection.md](docs/context-injection.md)。

## 当前状态

规范骨架已建立（2026-12-02）；治理层已实装（2026-12-03）：宪法、双注入 hook、permissions deny/ask、memory 知识层、文档一致性检查（checks/doc_consistency.js）。技术栈与首个功能 spec 待定。

## 开发流程

- 功能级：走 `specs/` SDD 相位（specify→plan→tasks→implement），见 `.codebuddy/rules/sdd-workflow.md`
- 小任务：走 `plans/` 轻量计划
- 纪律：编码四原则 / 测试 verify 先行 / 安全红线（三条 always 规则自动生效）
