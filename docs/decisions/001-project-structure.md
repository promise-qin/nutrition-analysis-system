# ADR 001：项目规范结构选型

日期：2026-12-02
状态：已接受

## 背景

为 VibeCoding 软件项目（三端互通：Web / Windows 桌面联网+离线 / 移动端）建立规范结构。主力工具为 CodeBuddy（唯一）。基于三轮调研（VibeCoding 生态、andrej-karpathy-skills、CodeBuddy 官方文档五页直读）。

## 决策

1. **主事实源用 `CODEBUDDY.md` 而非 AGENTS.md**：CodeBuddy 官方推荐新项目统一用 CODEBUDDY.md，且存在 CODEBUDDY.md 时 AGENTS.md 不被读取。单工具现状下 AGENTS.md 为死重；将来跨工具时建薄 AGENTS.md 指针切换，成本≈1 文件。
2. **`specs/` 留仓库根，不并入 docs/**：Spec Kit `find_project_root` 靠根目录 `.specify/` 定位、OpenSpec 的 specs/+changes/ 亦在根——挪入 docs/ 断送 CLI 兼容；docs/=稳态知识，specs/=活工件（agent 相位读写、tasks 有勾选态），语义分界即导航；加载机制两者无差异（都不自动注入），统一管理无加载收益。已完成功能归档至 `docs/archive/specs/` 实现"统一管理"。
3. **四层模型**：L0 主事实源（CODEBUDDY.md+rules always）/ L1 宪法（constitution.md，相位时读不自动注入，避免与 always 规则双重维护）/ L2 过程工件（specs/+plans/ 双轨）/ L3 硬约束（checks/+hooks）。
4. **always 规则配额 3 条**（coding-discipline/testing/safety）：官方建议 3-5 条；端级与流程规范全部走 agent-requested（仅元数据注入，正文按需读）。
5. **记忆/规则/ADR 三分工**：官方事实——项目记忆存本机 `~/.codebuddy/projects/<projectId>/memory/` 不随仓库共享。故团队共享决策→ADR，个人偏好→记忆，团队约定→rules+CODEBUDDY.md。
6. **hooks 落位 `.codebuddy/settings.json`**（占位待技术栈）：PreToolUse 拦危险操作（退出码 2 物理阻断）；Stop 完成契约（lint+test 全绿才放行，官方"退出码 2 强制继续"是实现位）。

## 后果

- 正面：上下文预算受控（自动注入仅 CODEBUDDY.md+3 条 always+元数据）；SDD 工件与硬约束挂钩（tasks verify→checks→Stop hook）；跨工具迁移成本低。
- 负面/权衡：CODEBUDDY.md 锁定 CodeBuddy 方言（可接受，单工具现状）；hooks 实装延后到技术栈拍板；端级规则正文为空占位待填。
- 待办（2026-12-03 更新）：技术栈拍板后填 frontend-web/desktop/mobile 正文与 checks 脚本、实装两个 hook；specs 编号已定 000 留脚手架。

## 增补（2026-12-03）

- **memory/ 目录**：新增仓库级知识流水（decisions.md 轻量流水 / pitfalls.md 踩坑档案 / glossary.md 术语表）。与 ADR 分工：ADR=正式架构决策（编号+对比+结论），memory/decisions=一句话流水；与规则内"已知陷阱"节分工：规则内=行为级高频提醒（≥5 条时迁移至 pitfalls.md 归档）。
- **文档新鲜度待办（技术栈/CI 定后评估，现明确不做防遗忘）**：checks/ 加 doc-drift 检查（死路径/幽灵命令/矛盾文件，参考 agents-doctor 规则子集）；frontmatter last_reviewed 日期+阈值；SessionStart 注入新鲜度提醒。当前阶段以触发式维护替代（CODEBUDDY.md §4.5 四触发 + 宪法"文档即活工件"节：版本头/季度审查/关联文件同步检查）。

## 增补二（2026-12-03）：双注入 hook 引入

- **决策**：注册 SessionStart（inject_context.js）与 UserPromptSubmit（remind_core.js）两个注入类 hook（`.codebuddy/settings.json`）——**软送达**（程序保证文本必达上下文，内容仍靠模型遵循），解决长对话上下文膨胀导致的规则稀释遗忘（用户实测痛点：不开新对话时早期注入的规则全文被稀释）。
- **内容规范**：摘录式——SessionStart 动态读 constitution §Must Never（读失败兜底硬编码）；每轮提醒硬编码四原则+红线一行版（<300 字符）；边界标签 `[SESSION-CONTEXT]`/`[CORE-REMINDER]`（防误当用户指令+调试可辨）；防漂移义务入 CODEBUDDY.md §4.5（改规则/宪法→当次核对 hook 摘录）。
- **不做**：PreCompact 注入（观察双 hook 效果后再议，见待办）；PreToolUse/Stop 硬生效类仍待技术栈（D1）。
