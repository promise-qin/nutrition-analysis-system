---
description: Web 前端规范：编写或修改 Web 端代码（组件/路由/状态/样式/API 调用）时参考。
alwaysApply: false
enabled: true
last_reviewed: 2026-12-28
---

# Web 前端规范（agent-requested）

> 正文为 Vue3/Element Plus 基座实态（2026-12-28 003 T007 重写，原 React 时代正文随 ADR 004 换轨作废）；desktop/mobile 维持占位（切片 3 触发）。
> 若内容增长为长文档+模板/脚本，迁移为 .codebuddy/skills/ 下的 Skill（references/ 渐进披露）。

## 1. 技术栈与版本

- Vite 8 + Vue 3 + TypeScript + Element Plus（依赖版本经 `web/pnpm-workspace.yaml` **catalog** 机制统一锚定）+ pinia + vue-router + vue-i18n + UnoCSS；工程位于 `web/`（yudao-ui-admin-vue3 vendored 基座，溯源与本地化改动见 `web/UPSTREAM.md`）。
- **包管理 pnpm**：`packageManager` 钉版 `pnpm@12.29.0`（本机/CI/锁文件三方锚一致）；engines 要求 `node ^22.22.1 || >=24.11.0`、`pnpm >=10.28.0`。基座无 `.npmrc`，registry 走 pnpm-workspace/环境配置。
- 本机命令通道：`COREPACK_NPM_REGISTRY=https://registry.npmmirror.com corepack pnpm <cmd>`（CI 走 pnpm/setup action——双通道一事实源，非漂移）。
- **契约类型生成管线**（openapi-typescript 7.13.0）：`corepack pnpm gen:api`（`server/docs/openapi.json` → `src/api/types/index.ts`，产物 gitignore 不入库，lint 豁免）+ `corepack pnpm check:api`（--check 断言：黄金文件变了没 regen 即 exit 1，本地防漏同步）。

## 2. 目录与命名约定

<!-- 待营养业务代码出现后按实态定（004+ 落位规则见 web/src/views/nutrition/README.md——五子目录×PRD FR 锚映射）；此前不预写，防幽灵规范 -->

## 3. API 调用约定

- **统一走契约层**：类型一律取 `src/api/types/` 生成产物，不绕过契约层手写请求/类型（三端唯一事实源=OpenAPI 契约，见 api-contracts 规则）。基座请求层（axios 封装+tenant-id 注入+token 无感刷新）在 `src/config/axios/`，沿用不改。
- **date-time 一律按 string 消费**（OpenAPI `format: date-time` 生成类型即 string；后端断言链保障 type 恒为 string——spec FR-003 三坑①）。
- 接口变更工作流：改后端 → `mvn test -Dtest=OpenApiSpecTest -Dopenapi.write=true -Dsurefire.failIfNoSpecifiedTests=false` 重导黄金文件 → `corepack pnpm gen:api` 重生成 → `corepack pnpm typecheck` 收口。

## 4. 样式约定

<!-- 待业务组件出现后定；已有执法机制见 §5 色值双轨——工具层优先（formatter/linter 能管的不进规则） -->

## 5. 常用命令速查（须在 web/ 下执行）

- `corepack pnpm dev`（vite --mode env.local，端口由 `.env` `VITE_PORT` 驱动，本地=80）
- `corepack pnpm typecheck`（vue-tsc --noEmit --incremental；alias of `ts:check`）
- `corepack pnpm lint`（eslint+stylelint+prettier 三件套串联 check；写入版 `lint:eslint`/`lint:style`/`lint:format`）
- `corepack pnpm build`（vite build --mode env.local；alias of `build:local`）

## 6. 高频机制（004+ 开发必用）

- **菜单驱动路由**：新页面=后端 `system_menu` 表插行（SQL 脚本化入库，环境间可重放）+ `src/views/` 落文件，前端动态注册（permissionStore.generateRoutes）。菜单 component 路径与 `import.meta.glob` 实际文件路径**必须逐字一致**（kebab/camel 错位=console"未找到视图组件"，003 T003 有 8 行错位先例）。菜单变更一律 SQL 脚本化（禁页面上手工增删后不留档）。
- **色值执法双轨**：写码**零 hex 字面量**——用 EP 变量族（`var(--el-color-primary)` 等，事实源 `src/styles/var.css`）；stylelint `color-no-hex` 管 style 块、ESLint hex 选择器规则管 script/template 表达式，新文件不在豁免清单（豁免=vendored 边界文件级枚举，见 `web/.stylelintignore`/`eslint.config.mjs`）。主色 #1677FF（003 T005 拍板，切换点 var.css 双块）。
- **vendored 边界**：改基座代码/配置前先查 `web/UPSTREAM.md`（本地化改动登记处）——优先配置不改源码；确需改源码的（如 T005 主色），逐项登记 UPSTREAM.md，豁免清单同步维护。上游不做月度同步，仅 advisory watch（安全公告月度关注）。
