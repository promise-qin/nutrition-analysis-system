# checks/ —— 可机械验证的检查脚本

> 用途：tasks.md 的 verify 步骤引用这里；Stop hook 完成契约调用这里。
> 命名：小写下划线（如 `lint_web.py`、`test_desktop.ps1`）；每脚本独立可执行、退出码 0/1。
> 状态：**文档一致性检查已实装**（`doc_consistency.js`，Stop hook 挂钩）；lint/test 类入口待技术栈拍板。

## 已实装：doc_consistency.js（治理层漂移守卫）

运行：`node checks/doc_consistency.js`（日常）/ `--hook`（Stop hook 模式，HARD_BLOCK 开关在脚本头）。

| 检查 | 内容 | 档位 |
|---|---|---|
| C1 死路径 | 8 个核心治理文档反引号路径引用逐一存在性验证 | error |
| C2 清单一致性 | memory/ 实际 .md 文件 ↔ README 清单双向差集 | error |
| C3 关键声明 | always 规则 frontmatter、双 hook 文件、settings.json 三事件、temp/.gitkeep 跟踪态、local 不跟踪、secrets/ 不存在 | error |
| C4 新鲜度 | 注入说明/宪法/README/CHANGELOG 日期 >90 天 | warn |

设计原则：宁可漏报不误报（二元确定性→error；启发式→warn）。升级路径：Stop hook 观察期 warn-only → 验证一个会话零误报 → HARD_BLOCK=true 阻断（exit 2）。检查项来源与决策依据见 ADR 001 增补五。

<!-- 规划中的脚本（技术栈定后建）：
lint_web     —— Web 端 lint
test_web     —— Web 端测试
lint_desktop / test_desktop —— 桌面端
test_mobile  —— 移动端
run_all      —— 总入口（Stop hook 完成契约用，纳入 doc_consistency）
-->
