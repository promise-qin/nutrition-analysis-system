---
description: Web 前端规范：编写或修改 Web 端代码（组件/路由/状态/样式/API 调用）时参考。
alwaysApply: false
enabled: true
last_reviewed: 2026-12-26
---

# Web 前端规范（agent-requested）

> 状态：**React 时代正文（2026-12-14 T15 填充）——ADR 004 已换轨 yudao-ui-admin-vue3 基座，技术栈/命令口径以 CODEBUDDY §3 与基座实态为准，全文待 003 T007 重写**；desktop/mobile 维持占位（切片 3 触发）。
> 若内容增长为长文档+模板/脚本，迁移为 .codebuddy/skills/ 下的 Skill（references/ 渐进披露）。

## 1. 技术栈与版本

- Vite 8 + React 18 + TypeScript 5.9 + antd 6 + ProComponents（beta 配套 antd 6）；工程位于 `web/`。
- **包管理 pnpm**：`packageManager` 钉版 `pnpm@12.29.0`（本机/CI/锁文件三方锚一致）；engines 要求 `node >=22.12.0`、`pnpm >=9`；`web/.npmrc` 配 npmmirror registry + `engine-strict=true`（版本不符早失败）。
- 本机命令通道：`COREPACK_NPM_REGISTRY=https://registry.npmmirror.com corepack pnpm <cmd>`（CI 走 pnpm/setup action——双通道一事实源，非漂移）。
- **契约类型生成管线**（openapi-typescript 7.13.0）：`corepack pnpm gen:api`（`server/docs/openapi.json` → `src/api/types/index.ts`，产物 gitignore 不入库）+ `corepack pnpm check:api`（--check 断言：黄金文件变了没 regen 即 exit 1，本地防漏同步）；消费锚点 `src/api/index.ts`（含 schema 级+字段级双引用示范）。

## 2. 目录与命名约定

<!-- 待切片 0 业务代码出现后按实态定（组件/页面/hooks/服务层组织方式） -->

## 3. API 调用约定

- **统一走契约层**：类型一律取 `src/api/types/` 生成产物，不绕过契约层手写请求/类型（三端唯一事实源=OpenAPI 契约，见 api-contracts 规则）。
- **date-time 一律按 string 消费**（OpenAPI `format: date-time` 生成类型即 string；后端断言链保障 type 恒为 string——spec FR-003 三坑①）。zod 单点解析为占位约定：实装挂切片 0 业务 API 层（届时在 API 边界单点解析，不散落组件）。
- 接口变更工作流：改后端 → `mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true -Dsurefire.failIfNoSpecifiedTests=false` 重导黄金文件 → `corepack pnpm gen:api` 重生成 → `corepack pnpm typecheck` 收口。

## 4. 样式约定

<!-- 待业务组件出现后定；工具层优先（formatter/linter 能管的不进规则） -->

## 5. 常用命令速查

- `corepack pnpm lint`（eslint+prettier）/ `corepack pnpm format`（写入）
- `corepack pnpm typecheck`（tsc --noEmit；noUncheckedIndexedAccess 已开——索引读返回含 undefined，不绕过）
- `corepack pnpm build`（tsc+vite build）/ `corepack pnpm dev`（127.0.0.1:5173）
