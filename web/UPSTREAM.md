# UPSTREAM —— 前端基座溯源

> 本目录由成熟开源基座 vendor 引入（ADR 004 决策：基础设施零自研，2026-12-25）。

| 项 | 值 |
|---|---|
| 上游仓库 | https://gitee.com/yudaocode/yudao-ui-admin-vue3 |
| 引入 commit | bb3c258（2026-12-24，`fix(iot): 修正 Cron 下次执行时间和频率显示`） |
| 上游版本 | 2026.11-snapshot |
| 引入日期 | 2026-12-25 |
| 引入方式 | 全量快照拷贝（排除 `.git`/`node_modules`/`.image`/`.vscode`；本地 PoC 验证后引入，报告见 PR #128） |

## 本地化改动（引入时叠加，git 历史可回溯）

- `package.json`：`packageManager` 10.28.0→`pnpm@12.29.0`（ADR 004 决策 3）；新增 `build`/`typecheck` 别名桥接与 `gen:api`/`check:api` 契约类型管线脚本（openapi-typescript，本仓 000-scaffolding T9 既有管线迁移）；devDependencies 增 `openapi-typescript`。
- `pnpm-workspace.yaml`：追加 `overrides.eslint-scope: 9.1.2`（2026-12-15 供应链钉版迁移）。
- `.env*`：`.env.example` 新建（敏感字段占位符化）；`.env.dev/.env.test/.env.stage/.env.prod` 芋道演示域名占位符化；`.gitignore` 移除 `!.env.local` 反向解禁（`.env`/`.env.local` 不入库）。
- `.prettierignore`/`.stylelintignore`/`eslint.config.mjs`：追加 `src/api/types/`（openapi-typescript 生成目录豁免 lint）。
- T002 裁剪实况（2026-12-26，PR #135）：17 个非目标业务模块裁剪（ai1/ai2/bpm/crm/erp/fms/hrm/im/iot/mall/member/mes/mp/oa/pay/pms/report/wms——views/api/路由/store 双侧 + 断链修复，3,806→560 文件）。
- T002 补漏·孤儿资产清理（2026-12-28）：T002 裁了 views/api/路由/store 四侧但漏了静态资产——`src/assets/` 七目录（ai/bpm/im/iot/mall/mp/pay，~2.3MB）+ `public/ajreport/`（report 模块孤儿子产物，仅两个 slider svg）删除，删前全量引用 grep 复核零命中（src/build/config/index.html 四面）；本地 `.env`（不入库）AJREPORT 三变量（UNIVER/PDF_FONT/HIPRINT）同步清除（src/build 零消费实证，`.env.example` 无此变量零 git 影响）。
- T003 菜单数据清理（2026-12-26）：`system_menu` 表 SQL 清理脚本见 `web/sql/menu-cleanup.sql`（25 闭包根，物理实删 3,312 行——含 eam/cms 两个从未进基座的模块数据；另 UPDATE 修正 8 行保留功能 component 数据错位）。
- T004 色值执法双轨化（2026-12-26）：三处 vendored 配置修改——①`stylelint.config.js` rules 增 `color-no-hex: true`（style 块零硬编码 hex，SC-001）；②`.stylelintignore` 增 12 文件 + `src/styles/**`（vendored 豁免，文件级枚举=我方/vendored 边界）；③`eslint.config.mjs` 增 hex 字面量执法块（核心 `no-restricted-syntax` + 官方 `vue/no-restricted-syntax`）+ 13 文件 vendored 豁免块（import 纪律常量复用）。scan_hex_colors.js 零改动转任治理 job 零依赖守卫。豁免死键属 advisory watch 例行核对项。
- T005 主色切换 #1677FF（2026-12-26，用户拍板 B 方案）：`src/styles/var.css` `html:root`/`html:root.dark` 双块主色族 14 行字面量替换（默认轨事实源，派生值由基座 mix() 公式再生成并经 #409eff 红锚断言同源）；`src/store/modules/app.ts` 四处同步（`elColorPrimary` 默认值/两处 `RGBA(64,158,255,0.1)`→`RGBA(22,119,255,0.1)` 菜单浅色选中底/两处 fallback `#409eff`）；`src/layout/components/setting/setting.vue` 系统主题 swatch 首项。**已知残留（内容色/非渲染色，不改动——vendoring 最小 diff 纪律）**：①`src/components/operate-log/operate-log.vue:31` 操作类型 Tag 分类色；②`src/views/home/index.vue:63` 演示图表色（004+ 重写对象）；③`src/utils/color.ts:88` PREDEFINE_COLORS 选色器色板内容；④`src/layout/components/tags-view/tags-view.vue:766` 沉浸式标签 mask SVG fill（mask 场景 fill 仅贡献 alpha 形状，可见色由同文件 `background: var(--el-color-primary)` 承担，改之零视觉收益）。**前瞻（2026-12-26 复审 P2-1 修正）**：EP 2.14.4 dist 已定义 `-rgb` 伴随变量（`--el-color-primary-rgb:64,158,255`——仍为基座默认主色旧值）；当前 EP 组件 CSS 零消费该变量族且基座 `setAllColorRgbVars()` 运行时重算兜底，风险未显——但若上游组件开始消费或升级 EP，var.css 需连带覆写 `-rgb` 族防半透明 UI 挂旧色（本仓未覆写），advisory watch 例行核对项。
- 芋道品牌残留清理①②（2026-12-28，待办 #24 拍板）：**tongji 百度统计插件移除**——`src/plugins/tongji/` 目录删除 + `src/main.ts:37` 导入行删除（插件自包含，引用闭环核实后移除；本地 `.env` 标题改"膳食营养分析系统"、`VITE_APP_BAIDU_CODE` 置空留占位）。③外链菜单 SQL 清理与④租户名/版权文案并入 T007 治理联动批次。
- T007 治理联动·品牌模板侧清理（2026-12-28 批2 执行实况）：A1 `index.html` meta keywords/description 芋道描述→膳食营养分析系统口径+A2 `lang="en"`→`zh-CN`（curl 直读断言）；A5 登录页"萌新必读" ElDivider+三条 iocoder ElLink 删除（login-form.vue）；A6 user-info 下拉"项目文档"入口删除（toDocument 函数+菜单项+openWindow 孤儿导入）；A7 901 弹窗剥离 iocoder 教程链接+上游导流文案（保留演示模式核心提示——locales errMsg901 文案无品牌词不动）；A8 footer 起始年份 ©2021→©2026；本地 `.env`（不入库）`VITE_APP_DOCALERT_ENABLE` true→false（37 页 DocAlert 组件行不删——env 开关隐藏渲染，vendored 最小 diff）+`VITE_APP_DEFAULT_LOGIN_TENANT` 芋道源码→山东国康（与 DB 租户名拍板值同步）。A3 favicon/logo 跳过（拍板：logo 属品牌资产非治理债务，等正式 logo 定稿后一轮换齐）。DB 侧③外链菜单 3 行（194 作者动态/347 Boot 文档/348 Cloud 文档）+④租户名"芋道源码"→"山东国康"——SQL 留档 `web/sql/brand-cleanup.sql`（三张备份表 system_menu_bak_t007/system_role_menu_bak_t007/system_tenant_bak_t007 留至 T008 终验后处置）。

- T-fix 暗色下自定义布局色让位修复（2026-12-28，用户实测拍板翻案"登记不改"方案 A，PR #151）：`app.ts` 两处接线——①`setCssVarTheme` 渲染分支加暗色守卫（`darkYields`：暗色×已自定义×拾色为浅色[`isDarkColor` 判] → 侧栏布局下 menu 派生主题不渲染、header 内联变量 `removeCssVar` 让位 var.css `.dark` 块；**顶部导航布局下浅色 header 让位时派生菜单同样让位**[复审 P2-1 修复]，`--top-tool-dark-bg-color` 守卫同步让位[复审 P2-2 修复，整 header part 按"未自定义"渲染]；深色自定义保留，同 `--top-tool-dark-bg-color` 先例语义）；②`setIsDark` 补 `setCssVarTheme()` 重渲染（原只重算主色族，菜单/头部变量切换明暗时不重渲染——冻结根因之一）。红绿实录：复现红态（暗色+菜单色板 #fff → 内联 `--left-menu-bg-color="#fff"` 压死 `.dark` 块）→ 修复后绿态十断言（让位/`#111827` 接管/深色 `#001529` 保留/切亮自动恢复 `#fff`/暗态刷新让位持久/亮色恢复）。通道：playwright-core（全局 npm）+ 系统 Chrome 库级脚本（agent-browser daemon 第 5 次同型挂起 + Chromium 网络探测被沙箱拦后降级，T003/T005/T008 走查通道纪律的库级等价物）。根因定性：基座自身注释承诺"默认颜色随明暗变化"（setting.vue:40/var.css:11）但点过色板后承诺失效；机制存在但接线不全（`--top-tool-dark-bg-color` 单变量有让位逻辑、`getMenuThemeByColor` 有 `isDarkColor` 分支、渲染循环有 `removeCssVar` 路径——三零件均未接入暗色切换链）。

- T4 demo 代码删除（2026-12-29，004-prod-hygiene）：`src/views/infra/demo/`（demo01/02 视图+表单）+ `src/api/infra/demo/` + `src/views/infra/sse/` + `src/views/infra/web-socket/` 四目录 8 文件删除（SSE/WebSocket 演示页——**通道保留**，`yudao.websocket.enable` 不动，站内信 WebSocketSenderApi 推送依赖不受影响）。**`src/api/infra/sse/index.ts` 裁剪（任务文偏差处置，登记 004 tasks 偏差清单）**：删 `sendSseDemo`/`SseDemoSendReqVO` 演示 API，保留 `getSseConfig`/`SseConfigRespVO`/`closeSseConnection` 通道 API——`views/system/notice/modules/push-form.vue`（系统通知真实业务页）消费 `getSseConfig`，任务原文"整删 api/infra/sse/"会编译红；保留面与"删页保通道"拍板同向。生成类型 demo 残留随 T5 gen:api 收敛（`src/api/types/` 源头在 server 契约）。

## 已知行为（登记项，部分已修复）

- **暗黑模式导航栏不变色（原登记方案 A"记录+验证"，2026-12-28 用户实测拍板翻案为 bug 并修复——见上方 T-fix 条）**：原根因 `setIsDark` 只重算主色族；菜单/头部被标记"已自定义"即浅色内联冻结压死 `:root.dark` 块——误点设置抽屉色板首项（#fff）极易触发。原规避=设置抽屉"清空缓存并刷新"。四参照系调研（EP 官方 `:root`+`.dark` 双块为成熟规范、vben 同款冻结）结论曾拍板**不改 vendored 代码**；**用户翻案后已修复**（T-fix 暗色让位：暗色下浅色自定义让位 `.dark` 块、深色保留、切亮自动恢复——不再需要清缓存）。待办 #48 断言口径更新：干净态切暗色导航栏 `#111827`（T008 终验断言承载，绿态六断言已预验）。

## vendored 品牌残留有意保留清单（注记锚——人工核对锚点，非机器断言）

| 保留项 | 原因 |
|---|---|
| `web/README.md` 与 `package.json` 上游身份字段（name/description/author） | vendored diff 对照成本（用户拍板 2026-12-28，ADR 004 增补一合规注记同源） |
| `src/api/types/` 生成目录品牌词 | 生成产物（openapi-typescript 从 server 侧契约生成），源头在 server 侧 |
| 注释级 iocoder/yudao 溯源（如 sso-login.vue 示例 URL） | F 类：代码注释属上游溯源信息，不构成用户可见品牌暴露 |
| MIT 义务边界 | LICENSE 文件及版权行（义务仅此，UI 品牌清理全部合法——2026-12-28 合规矩阵核实） |

## 上游同步通道

- 芋道上游 advisory watch 长期循环（memory/pending-rules.md 既有待办）：月度发版关注安全公告与关键修复。
- 不做上游月度自动同步（ADR 004：vendored 快照基线+git 历史双保险可逆）。
