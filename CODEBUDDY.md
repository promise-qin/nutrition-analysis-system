# 项目说明（CODEBUDDY.md）

> 本文件是 AI 的主事实源：每次对话自动加载。目标 ≤200 行，只放"每任务都需要"的内容。
> 注：本文件存在时 AGENTS.md 不被读取；@导入最多 5 层。

## 1. 项目定位
<!-- 一句话：膳食营养分析系统是什么、给谁用 -->
<!-- 三端互通形态：Web 端 / Windows 桌面端（联网+离线）/ 移动端 -->

## 2. 目录地图
<!-- 一行一目录，指明用途与"谁在何时读"：
| 路径 | 用途 | 自动注入? |
| .codebuddy/rules/ | 行为规则（3 always + agent-requested） | always 全文 / 其余仅元数据 |
| specs/ | SDD 活工件（每功能 NNN-目录：spec/plan/tasks） | 否，相位时读 |
| plans/ | 轻量计划（小任务） | 否 |
| checks/ | 可机械验证检查脚本 | 否，verify 步骤引用 |
| docs/decisions/ | ADR 架构决策（团队共享） | 否 |
| docs/research/ | 研究报告归档 | 否 |
| docs/archive/specs/ | 已完成功能 spec 归档 | 否 |
| temp/ | 一次性产物，收尾即删 | 否 | -->

## 3. 构建与测试命令
<!-- 待技术栈拍板后填：build / dev / lint / typecheck / test / 三端各自的命令 -->

## 4. 工作纪律索引
<!-- 4.1 上下文分工：团队约定→本文件+rules；团队决策→ADR(docs/decisions/)；
        个人偏好→记忆（本机，不随仓库）；一次性任务要求→对话内直接说
     4.2 SDD 流程：功能级开发必须走 specs/ 相位（见 .codebuddy/rules/sdd-workflow.md）；
        进入相位前先读根目录 constitution.md（不用 @ 导入，避免每次注入）；
        编码纪律现为 12 条准则结构（Karpathy 四原则 + agent 工作流 8 条）
     4.3 temp/ 纪律：脚本与中间产物放 temp/，任务收尾当场删除
     4.4 文档纪律：结构性变化（新增目录/功能）当次同步 README.md -->

## 5. 编码约定（仅"与默认习惯不同"的部分）
<!-- 语言级细则下放 agent-requested 规则（frontend-web/desktop/mobile/api-contracts）；
     此处只留全局例外，例如：提交信息格式、错误处理风格等，待技术栈定 -->

## 6. 边界与安全
<!-- 指向 .codebuddy/rules/safety.md（always）；此处只写项目特定红线 -->
