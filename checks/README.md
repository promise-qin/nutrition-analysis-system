# checks/ —— 可机械验证的检查脚本

> 用途：tasks.md 的 verify 步骤引用这里；Stop hook 完成契约调用这里。
> 命名：小写下划线（如 `lint_web.py`、`test_desktop.ps1`）；每脚本独立可执行、退出码 0/1。
> 状态：占位——待技术栈拍板后创建（建议形态：每端一个 lint+test 入口 + 一个总入口）。

<!-- 规划中的脚本（技术栈定后建）：
lint_web     —— Web 端 lint
test_web     —— Web 端测试
lint_desktop / test_desktop —— 桌面端
test_mobile  —— 移动端
run_all      —— 总入口（Stop hook 完成契约用）
-->
