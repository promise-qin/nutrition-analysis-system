# Plan: 003-frontend-base（前端基座）

<!-- last_reviewed: 2026-12-25 -->

**Status**: Draft
**Input**: specs/003-frontend-base/spec.md（Approved 2026-12-25，11 FR/5 SC）+ ADR 004 + 评估报告（PR #126）+ PoC 报告（PR #128）。PoC 已实证：CJK 路径五绿、admin 登录对接我方 DB、856 菜单、keep-alive PRESERVED、水印实效。

## 技术约束

- **技术栈**：Vue 3 + TypeScript + Vite + Element Plus（基座自带）+ pnpm（**全仓统一 12.x**——`web/package.json` packageManager 由基座钉 10.28.0 升至 12.29.0，ADR 004 决策 3 用户拍板；验收=三绿，红则回报不静默降级）。基座源快照：D:\poc\yudao-vue3 HEAD bb3c258（`2026.11-snapshot`，node engines `^22.22.1 || >=24.11.0`——本机 node v24.16 满足）。**零新依赖引入**（无 npm 新包，safety §2 宪法审查豁免面）。
- **架构**：vendor 全量快照进 `web/`（server/UPSTREAM.md 同款先例）+18 业务模块裁剪（保留 system/infra/home/login/profile/error/redirect/iframe 骨架）+ nutrition/ 落位预留。三端公共资产（OpenAPI 契约/类型管线/server）零改动。
- **数据**：无新数据模型。菜单数据清理（DB system_menu 表被裁模块行）方案见 §技术方案 F。字段建模挂 [fact:data-source] 闸门（004-营养口径底座 data-model 相位前——本 plan 不建任何营养字段）。
- **合规**：env 安全（FR-007：AES 密钥/默认租户占位符化——.env 入 .gitignore，.env.example 入库，VITE_BASE_URL=http://127.0.0.1:48080 入默认值，2026-12-25 用户拍板）；许可证 MIT（基座）确认无传染。

## 技术方案

### A. vendor 引入（→ FR-001/002/007/010）

1. **引入步骤**：`git rm -r web/src web/public web/package.json …`（旧 React 工程整删，api/client.ts 与 React 代码全弃——ADR 004：5,555 行转历史参考）→ 拷入 D:\poc\yudao-vue3 全量快照（含 .env 处理）→ `packageManager: pnpm@12.29.0` 改写 → `corepack pnpm install`（npmmirror 通道）→ `dev`（server 48080 活实例下 admin/admin123 登录）→ `build`。三绿为唯一验收口径（SC-001）。
2. **UPSTREAM.md 登记**（FR-010）：`web/UPSTREAM.md` 新建——基座仓 URL/commit bb3c258/版本 2026.11-snapshot/引入日期/裁剪范围/上游同步通道（advisory watch 长期循环既有）。
3. **env 模板化**（FR-007）：`.env` 入 `.gitignore`；`.env.example` 入库——密钥字段占位符（如 `your-aes-key-here`）、`VITE_BASE_URL=http://127.0.0.1:48080` 实值默认（非机密，CODEBUDDY §3 同口径）。PoC 时 `.env` 已验证可登录（dev 起 80 端口）——plan 相位不重验，implement 按 verify 走。

### B. pnpm 12 升级（→ FR-002）

4. **单一动作**：packageManager 10.28.0→12.29.0 改写后 install/dev/build 三绿即过（PoC 环境本机 pnpm 12.29 全绿先例；升级风险=edge case 已红线化——红则停下回报重拍）。engines `^22.22.1 || >=24.11.0` 与本机 node v24.16 兼容已核。

### C. 18 模块裁剪（→ FR-003/004，SC-002/003）

5. **裁剪清单**（src/views 与 src/api 双侧同名目录）：ai/bpm/crm/erp/fms/hrm/im/iot/mall/member/mes/mp/oa/pay/pms/report/wms（18 个；PoC 快照实测 views 26 目录−保留 8 骨架 = 18）。**裁剪顺序**：①删 api 侧 → ②删 views 侧 → ③引用链反查（grep 被裁模块名于 src/ router/store/utils）→ ④ts:check 断链兜底修复（删对应路由映射/组件注册，禁恢复被裁模块——spec Edge Case 纪律）。
6. **菜单数据清理**（开放问题②，FR-004）：**SQL 清 system_menu 被裁模块行**（方案对齐 PoC 实测 194 条"未找到视图组件"报错根因——DB 菜单含被裁模块 component 路径）。**对比前端容错方案**：SQL 清零后 console 报错根除（SC-003 验收唯一路径）；前端容错只遮掩报错不治根因（菜单数据与代码事实漂移永久存在），且 SQL 清理可逆（菜单数据可重导）。**SQL 清理登记**：删除语句入 `web/UPSTREAM.md` 或独立 SQL 文件，菜单重导脚本留档（上游发版对照时重放）。被否方案：前端路由注册容错过滤——遮掩根因+漂移永续。

### C2. 保留骨架加固（基础设施零自研边界守护）

7. **保留面**：system/infra/home/login/profile/error/redirect/iframe（+全框架层 layout/store/router/utils/components/hooks）。骨架不重构不"改进"——手术边界：只删被裁模块的引用，不动保留代码任何行（Karpathy 原则 3）。
8. **a11y 继承**（FR-011）：EP Menu 原生键盘可达（PoC 实测菜单渲染+PR #125 salvage 设计意图）——无动作项，FR-011 属登记性验收（键盘 Tab 导航走查一次即可）。

### D. 治理链接续（→ FR-008，SC-004）

9. **scan_hex_colors 适配**：白名单路径加 `.vue` 后缀扫描+EP 变量族豁免（`--el-color-*`/`--el-*` 形态）+002 token 值平移后基座文件白名单（layout/theme 相关）。**002 token 平移**：DESIGN.md token 值（色/字体）经 EP CSS 变量族（elColorPrimary `--el-color-primary` 族）平移——**值不变机制重写**（002 本就抄 antd 默认值，#1677FF 与 EP 主色一致——评估报告 §4 实锚），DESIGN.md 机制段改写属治理联动任务。
10. **CI frontend job 映射**：CI 三步（install+类型/lint/build）命令映射基座脚本形态——基座脚本名核对（`ts:check`/`lint`/`build` vs 现行 CI 的 `typecheck`/`lint`/`build`），`.github/workflows/ci.yml` 对应行改写。**开链即绿纪律**：CI 改动 PR 内先本地全绿再推。
11. **15 文件治理联动**（ADR 004 后果⑤清单）：ADR 002 增补注记/constitution Tech Stack/CODEBUDDY §2/§3/frontend-web.md 全文重写/DESIGN.md 机制段/pending-rules 三条销项/…（全清单 ADR 004 后果⑤原文）——**统一落在 tasks 的独立任务**（治理联动任务），不混入 vendor/裁剪任务。
12. **gen:api 类型管线双轨**（spec 假设层已定）：openapi-typescript 生成类型保留（纯 TS 跨框架）+基座手写 VO 惯例并存——`web/src/api/types/` 生成目录保留，基座手写接口用基座惯例。双轨不强制同步（基座 API 层与生成类型各自独立），gen:api/check:api 命令保留挂 CI。

### E. 落位预留（→ FR-009）

13. **nutrition/ 骨架**：`src/views/nutrition/README.md`（落位说明：004+ 各功能落位规则——profile/tags/measurement/survey/food-composition 五子目录建议+菜单驱动机制说明[后端菜单动态注册]）+ 空目录结构。不建任何页面/组件/字段（非目标红线）。
14. **路由机制说明**：plan 留档（本文件 E 节+nutrition/README.md）——动态路由=基座 permissionStore.generateRoutes（get-permission-info → 组件注册），004+ 新页面=system_menu 插数据+views/nutrition/ 落文件。

### F. Edge Cases 验收预案（spec §Edge Cases 落实）

15. **pnpm 12 红**：停下回报用户重拍（不静默降级——ADR 004 决策 3）。
16. **裁剪断链**：按引用链反查修复，禁恢复被裁模块（ts:check 兜底）。
17. **菜单错配**：方案 C6 SQL 清理（方案 6）——登录后 console 零"未找到视图组件"报错（SC-003）。
18. **env 密钥**：方案 A3 模板化（FR-007）。

## 数据模型

无（营养字段建模挂 [fact:data-source] 闸门归 004——本 plan 零数据模型变更；菜单数据清理属运维数据操作非建模）。

## 契约变更

无（三端契约不动——OpenAPI 黄金文件/类型管线保留双轨；本功能纯前端基座换轨，api-contracts 规则适用面：无契约变更）。

## 风险与权衡

- **pnpm 12 升级风险**（spec Edge Case ①）：红则回报重拍，已红线化。
- **裁剪断链风险**（spec Edge Case ③）：引用链反查+ts:check 兜底；预计断链点=router 动态组件映射/store 模块引用/utils 工具函数引用。
- **菜单数据漂移风险**（spec Edge Case ④）：SQL 清理可逆（脚本留档重放），advisory watch 对照时重放验证。
- **上游同步冲突风险**（spec Edge Case ⑤）：不处理（UPSTREAM.md 登记快照基线+advisory watch 长期循环既有）。
- **被否方案**：①前端容错过滤菜单（遮掩根因——方案 6 已否）；②React 保留+ProLayout 迁移（PR #125 已 close 不合并——多标签页无成熟整件结构性出局，ADR 004 重审记录在案）；③vben 线（CJK 红须出仓——破坏单仓治理）。
- **治理联动 15 文件**（ADR 004 后果⑤）：独立任务承载防 vendor PR 臃肿；CODEBUDDY.md:6 滞后表述（003-营养口径底座→实为 003-frontend-base）在该任务收口。
- **PR #128 附录环境注记**：基座 dev 起 80 端口（PoC 口径），本仓 dev 口径以基座 vite config 为准——implement 相位核对并登记（不影响验收：登录链路已实测）。
