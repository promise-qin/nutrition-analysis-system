---
description: Windows 桌面端规范：编写或修改桌面端代码（窗口/离线数据/同步/打包）时参考。联网与离线双模式是本端核心约束。
alwaysApply: false
enabled: true
last_reviewed: 2026-12-12
---

# 桌面端规范（agent-requested）

> 状态：占位骨架——技术栈已定 Electron（ADR 002 决策 4），正文待切片 3（Electron 壳竖切）时以真实命令/代码模式填充（2026-12-08 拍板：壳不进 000，随切片 3——frontend-web 同批拆分先例见 pending-rules 待办 #6）。
> 核心约束：联网+离线双模式；离线数据与三端同步一致性。

## 1. 技术栈与版本
<!-- 待切片 3 填：electron-vite 工程结构 / SQLite(WAL) 本地库 / electron-updater 差分发版 / 安全基线（contextIsolation+sandbox+preload 白名单）-->

## 2. 离线模式
<!-- 要点：离线优先数据设计；联网后的同步策略；冲突解决规则待定 -->

## 3. 与 Web/移动端互通
<!-- 要点：走 api-contracts 契约；离线数据模型与契约模型的一致性 -->

## 4. 打包与发版
<!-- 待定 -->
