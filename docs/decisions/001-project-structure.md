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
- 待办：技术栈拍板后填 frontend-web/desktop/mobile 正文与 checks 脚本、实装两个 hook；specs 编号起点（000 脚手架 vs 001 首功能）待定。
