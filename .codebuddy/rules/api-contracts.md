---
description: 三端互通契约规范：涉及 API 设计、数据模型、接口变更的任务必须参考。契约是三端唯一事实源。
alwaysApply: false
enabled: true
last_reviewed: 2026-12-12
---

# 三端互通契约（agent-requested）

> 状态：占位骨架——待与首个功能 spec 共同成型。
> 原则：契约先行（constitution 原则之一）；端实现后行。

## 1. 契约存放
<!-- 要点：specs/NNN-feature/contracts/ 为功能级契约源；稳定后的全局契约索引待定位置 -->
<!-- 现况（T6/T9 已落）：当前权威契约物 = server/docs/openapi.json 黄金文件（OpenApiSpecTest 断言守护），前端类型经 web gen:api 管线生成（src/api/types/，零入库）；首个业务 API 契约属切片 0 -->

## 2. 变更流程
<!-- 要点：改契约必须先改 specs 契约文件再改实现；破坏性变更走 ADR -->

## 3. 数据模型约定
<!-- 待定：ID/时间/分页/错误码等跨端约定 -->

## 4. 版本与兼容
<!-- 待定：离线桌面端对旧契约的容忍窗口 -->
