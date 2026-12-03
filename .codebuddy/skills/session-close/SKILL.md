---
name: session-close
description: 会话收尾与交接：结束会话、切换任务或压缩前使用。写 HANDOFF.md 交接文件（引入 pfangueiro/claude-code-agents handoff 五节格式，本地化），并核对悬空待办已登记。
---

# 会话收尾（session-close）

> 引入自 pfangueiro/claude-code-agents 的 handoff skill（五节格式），本地化点：Next Steps 条目必须同步登记至 pending-rules 任务待办区（悬空待办根治——对话是瞬时层，仓库才是持久层）。

## 何时使用

- 长会话结束前 / 压缩（/compact）前 / 切换任务计划返回时
- 与 coding-discipline 补充准则第 9 条（收尾两清单）配合执行

## 步骤

1. 检查项目根 HANDOFF.md 是否已存在——存在则先读再更新（不盲目覆盖）
2. 写/更新 HANDOFF.md（五节格式如下，<100 行；含当前 git 分支与日期；文件路径具体——下个会话零上下文）
3. **悬空待办核对**：对话中承诺的"待验证/待执行/下一步"逐条核对——已登记到 pending-rules 任务待办区的划掉；未登记的**当场登记或写入 HANDOFF 的 Next Steps 并注明待登记**
4. 最终回复以两清单结束：**Left undone**（每项带文件）+ **Decisions for you**（待你拍板的选择）

## HANDOFF.md 格式（canonical）

```markdown
# Handoff — 膳食营养分析系统
**日期**: YYYY-MM-DD HH:MM
**分支**: 当前 git 分支

## Goal
本次会话总体目标。

## Current Progress
- 本会话完成了什么（文件+路径）
- 做了什么决策+理由（指向 ADR/流水）

## What Worked
- 成功的做法/模式/关键洞察

## What Didn't Work
- 试过并放弃的方案（含原因）——下个会话不重蹈
- 踩过的坑（指向 pitfalls.md 条目）

## Next Steps
1. 具体可执行的下一步（含文件路径与所需上下文）
2. 按优先级排序
3. **每条须已登记 pending-rules 任务待办区（登记状态标注）**
```

## 规则

- HANDOFF.md 已 gitignore（个人交接文件，不进 diff/PR）
- 单一交接文件：每次更新（不是追加）——过期交接比没有更糟
- 写完即停：不要写完交接又继续写代码（防文档与代码错位）
- 与外部目录分工：handoffs 归档目录不建（单人项目，会话级够用）
