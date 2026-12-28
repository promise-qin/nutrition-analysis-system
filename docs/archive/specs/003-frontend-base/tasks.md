# Tasks: 003-frontend-base（前端基座）

<!-- last_reviewed: 2026-12-28（T007 实施档） -->

**Status**: Approved（2026-12-25 用户评审门确认——独立证伪复审 P1×2/P2×4/P3×5 全修复后，用户完整审视拍板）；implement 进行中（T001-T008 完成，8/9——T003/T004/T005/T006 于 2026-12-26/2026-12-28、T007 于 2026-12-28（两批 PR 拆分+品牌清理并入）、T008 于 2026-12-28（暗色 bug 修复 PR #151 前置先行+终验收敛），T003-T008 用户明示豁免"每任务新会话"纪律；仅剩 T009 归档）
**Input**: specs/003-frontend-base/spec.md（Approved 2026-12-25，11 FR/5 SC）+ plan.md（评审门经 PR #131 关闭，A-F 16 方案点）+ ADR 004。

> 任务→用户故事映射：T001→故事1/FR-001/002/007/010 ｜ T002+T003→故事2/FR-003/004 ｜ 故事3（FR-005/006）基座原生继承——验收断言落 T008 终验走查 ｜ T004+T005+T006→故事4/5/FR-008/009（T006→故事5）｜ T007→故事4/FR-008 治理联动 ｜ T008+T009→收敛与归档（T008 含故事3 断言+FR-011 a11y 走查）。
>
> 走查前置条件（T001/T003/T005/T008 需要）：`docker compose up -d` 双容器 healthy + `cd server && mvn spring-boot:run`（48080 活实例，local profile）+ `cd web && corepack pnpm dev`（端口以基座 vite config 为准——PR #128 附录注记，implement 核对登记）。走查通道纪律：agent-browser 优先，故障 60s 止损降级 playwright-cli（001 惯例）。
> implement 相位纪律：每任务新会话（sdd-workflow §4）；豁免须用户明示。
> 2026-12-25 调研补充（advisory watch 观察项登记，随本 PR）：antdv 本体 4.2.6 停发 25 个月（维护者离场实证——issue #8571 官方零回应）；antdv-next 活跃但月下载 4.1 万（EP 的 1%）；vben CJK 警告仍在且 web-antd 无法脱离 monorepo。用户拍板维持 EP 基座；主色意向 #1677FF（T005 正式拍板）。

## 任务清单

### Phase 1 基座就位

- [x] T001 基座 vendor 引入与三绿 → verify: `cd web && corepack pnpm install && corepack pnpm dev && corepack pnpm build` 三命令全绿（SC-001，dev 起服后 agent-browser 断言首页 HTML 200+admin/admin123 登录跳工作台动态菜单渲染——FR-001 故事1场景2）+ `corepack pnpm typecheck && corepack pnpm lint && corepack pnpm check:api` 三检查绿 + `git ls-files 'web/.env*'` 集合恰为 5 个预期文件（.env.example/.env.dev/.env.test/.env.stage/.env.prod——mode 文件占位符化入库支撑 CI 构建，`.env`/`.env.local` 本地不入库）+ 6 项敏感字段抽查全占位符（grep 快照 .env 实值清单零命中——FR-007）+ 推 PR 后 CI frontend job 五步绿（install/gen:api/typecheck/lint/build）          <!-- blocked by: 无 -->

  **verify 实录（2026-12-26，implement）**：
  - 三绿：install 全绿（pnpm 12.29.0，"Lockfile passes supply-chain policies"+Done；**lockfile 经 `pnpm clean --lockfile` 一次性重建**——快照源 lockfile 锁 npmmirror tarball URL 与 pnpm 12 严格验证冲突[ERR_PNPM_TARBALL_URL_MISMATCH 265 条]，官方 help 路径重建后仅含 integrity 哈希、registry 无关；重建后本地 npmmirror 与 CI npmjs 均可验证）；dev 起服 **80 端口**（`.env` VITE_PORT=80，PR #128 附录注记吻合——本仓 dev 口径以此为准登记）；build ✓ built in 58.93s。
  - 登录断言（agent-browser）：首页 HTML 200 + `/src/main.ts` 200（场景1）；admin/admin123 登录 → `POST /system/auth/login → 200`（141ms）→ 跳 `/index` 工作台 → **动态菜单 856 项渲染**（get-permission-info 200）；console "未找到视图组件" 0 条（PoC 基线 194 属 T003 裁剪后错配，全量快照无此问题）。登录按钮触发需先选租户"芋道源码"（combobox 默认未选中时点登录无请求）。
  - 三检查：typecheck 绿（vue-tsc 3m11s）；lint 绿（**首次红：hrm/performance 一个 .vue 文件 Prettier 格式不符——`lint:format` 单文件修复后复绿**，该模块属 T002 裁剪范围）；check:api 绿（gen:api 先行生成 26k 行类型）。
  - env verify：`git ls-files 'web/.env*'` 提交后恰 5 文件；敏感字段 grep 实值零命中（AES 双 KEY/BAIDU 双 KEY 4 项高危值全库零命中——复审 git grep+全量 diff 落盘双验证；"芋道源码"/admin123 在基座演示代码 social-login.vue 与生成类型 example 值中有命中，属上游公开演示值非机密，如实登记）。
  - **实施偏差登记（4 项，均如实）**：①lockfile 重建（上述）；②`pnpm approve-builds core-js vue-demi` 增补进 pnpm-workspace.yaml allowBuilds（pnpm 12 供应链默认拒绝未裁决构建——core-js/vue-demi 为基座依赖图必需，人工裁决批准）；③后端起服发现 `mvn spring-boot:run` 在聚合根跑不了（No plugin prefix）且单模块跑 checkstyle 路径红——正确路径 `cd server && mvn install -DskipTests`（约 2.5 分钟）后 `cd yudao-server && mvn spring-boot:run -Dspring-boot.run.profiles=local`（运行验证语境 skip lint 不影响提交链——mvn verify/CI 正常全跑）。此为 CODEBUDDY §3 未覆盖的运行口径，T007 治理联动时回填；④**CI typecheck 断链修复（复审 P1 闭环）**：`auto-imports.d.ts`/`auto-components.d.ts`（unplugin dev 模式生成，原被 gitignore `auto-*.d.ts` 忽略）本地有文件 CI 全新 checkout 无 → vue-tsc TS2304 大面积断链——修复=gitignore 加 `!src/types/auto-*.d.ts` 反向解禁两文件入库（`.eslintrc-auto-import.json` 同类先例），CI 可复现性恢复。
  - **CI typecheck 断链修复后远程 frontend job 复跑绿确认**（见合并前复审核记 PR-133.md）。

  内容（plan 方案 1-4+10 CI 联动部分）：
  1. `git rm -r` 旧 React 工程（src/public/package.json/eslint.config.js/tsconfig 等旧文件，.gitignore 保留待基座覆盖）；**另手工删除本地未跟踪的 `web/dist/`**（git rm 不覆盖未跟踪产物，防基座文件混入旧构建缓存）
  2. 拷入 D:\poc\yudao-vue3 全量快照（**排 `.git`/`node_modules`/`.image/`**；pnpm-workspace.yaml/pnpm-lock.yaml 必须随迁——`element-plus: "catalog:"` 依赖 workspace catalog 定义；Dockerfile.dev/docker-compose.dev.yaml 等上游部署文件一并带入，UPSTREAM.md 登记范围）。**现行 web/pnpm-workspace.yaml 的 `overrides`（eslint-scope 9.1.2 供应链钉版——2026-12-15 事故根治）随覆盖丢失：迁移该条目进基座 workspace 文件保留钉版（jsx-a11y peer 豁免随 React 弃用作废不迁）**
  3. package.json：`packageManager` 10.28.0→`pnpm@12.29.0`（plan 方案 4）；加 `"build": "pnpm build:local"` 与 `"typecheck": "pnpm ts:check"` 两别名桥接（plan 方案 1+10——基座无裸 build/typecheck 命令，spec SC-001/CI 命令名零改动）；加回 `gen:api`/`check:api` 脚本与 `openapi-typescript` devDep（本仓既有管线迁移，非新依赖——safety §2 豁免；生成目录 `src/api/types/` 需同步加入基座 `.prettierignore`/stylelint ignore 与 tsconfig include 核对，防生成 26,579 行文件炸 lint）
  4. env 入库决策（FR-007，复审修订版——基座 .gitignore 实况：`*.local`+`!.env.local` 反向解禁，4 个 mode 文件无任何 ignore 规则，根 .gitignore 只覆盖 `.env`/`.env.local`）：①`.env`（4,342 字节主配置含 AES 密钥样例）不入库——根 `.gitignore` `.env` 规则已覆盖；②`.env.local` 不入库——基座 web/.gitignore 的 `!.env.local` 反向解禁规则**删除**（该文件为 `dev` 模式 `vite --mode env.local` 的本地覆盖，开发者从 .env.example 拷贝）；③`.env.dev/.env.test/.env.stage/.env.prod` 4 个 mode 文件**占位符化后入库**（plan 方案 3 `.env.prod` 同批核对口径推广到全部 mode 文件——mode 构建需要且上游公开样例值非机密）；④`.env.example` 新建——6 项敏感字段占位符化（API 加密双 KEY/BAIDU 双 KEY/AJREPORT 双 CDN URL/默认租户/账号/密码，上游公开样例值属卫生动作）；`VITE_BASE_URL=http://127.0.0.1:48080` 实值默认（2026-12-25 用户拍板）
  5. `web/UPSTREAM.md` 新建（FR-010）：基座仓 URL/commit bb3c258/版本 2026.11-snapshot/引入日期/裁剪范围（T002 后回填实况）/上游同步通道（advisory watch 既有循环）
  6. CI frontend job 核对（plan 方案 10）：`.github/workflows/ci.yml` frontend job `node-version: '22'`→`'24'`（基座 engines `^22.22.1 || >=24.11.0` 冲突红——plan 严格审视轮发现）；lint 映射核对（基座 `lint`=eslint+stylelint+prettier 三件套串联，CI 无需单列 stylelint）；`typecheck` 别名桥接生效确认；CI build 缺 `.env`（本地文件不入库）——`build:local` 以空 env 编译属预期（import.meta.env 内联空值不致红），CI 绿即证
  7. pnpm 12 升级若 install/dev/build 任一红：停下回报用户重拍，不静默降级（spec Edge Case ①/ADR 004 决策 3）

### Phase 2 裁剪

- [x] T002 模块裁剪与断链修复 → verify: `cd web && grep -rlEw "(ai|bpm|crm|erp|fms|hrm|im|iot|mall|member|mes|mp|oa|pay|pms|report|wms)" src/ --include="*.ts" --include="*.vue"` 零输出（词界版——复审实测：无 `-w` 时 71/81 文件因 `email`/`import`/`main` 等子串误报；带 `-w` 实测 23 文件全为真实模块引用，裁后应零；命中白名单外部残留时逐项人工核对登记）+ `corepack pnpm ts:check && corepack pnpm build` 双绿（FR-003——src/ 全域口径，与 spec 独立测试同）+ `find src -type f | wc -l` 实测计数登记（SC-002 量级锚 ≤1,200，基线 3,806）          <!-- blocked by: T001 -->

  **verify 实录（2026-12-26，implement）**：
  - **词界 grep**：唯一残余命中 `src/api/types/index.ts`——openapi-typescript 从后端契约黄金文件生成的类型目录（被裁模块的后端 API 契约仍完整在 openapi.json，再生成必然出现），属**生成产物白名单残留**（T004 白名单路径含 api/types/，SC 语义不适用）；除此之外 src/ 零命中。captcha verify.vue 的 base64 假阳性（`Biz` 前缀 import 误报）实测无 constants 导入。
  - **双绿**：ts:check 绿（断链仅 1 处：tool-header.vue FmsAccountSetSwitch 导入，删导入+渲染两行闭合）；build 绿（rolldown 58s→27s 二跑缓存态，dist/index.html 落盘且被 .gitignore 正确覆盖——dist/ajreport、dist/tinymce 为基座 public/ 静态资源拷贝，非模块代码）。
  - **文件计数**：`find src -type f | wc -l` = **560**（SC-002 量级锚 ≤1,200 达标，基线 3,806 → 收敛 85%）。
  - **lint**：绿（eslint+stylelint+prettier 三件套；T001 预告的 hrm Prettier 红随模块删除自消）。
  - **run_all**：exit 1 唯一红=scan_hex known-red（PR #133 基线 105 文件 803 处 → 裁剪后**命中 7 文件 126 处**——扫描文件总数 269，全部命中位于保留框架层，红项大幅收敛无新增，T004 承载不变）；agentsmd-lint 绿+doc_consistency 绿（0 warning——PR #134 归档时收掉 C4b 两处观察期 warning）；design-md-lint 降级 warn（T005 承载不变）。
  - **断链修复实录（超出"删引用"预判的触碰面，均属"删对应组件注册/工具引用"范畴）**：
    1. tool-header.vue：FmsAccountSetSwitch 导入+渲染（fms 账套切换挂顶栏）+ IM 聊天入口整链（im computed/goToChat 渲染块/router+openWindow 孤儿导入——目标路由 ImHome 已裁）
    2. app.ts store：im 特性四点（type/state/getIm/setIm）——IM 入口在顶栏死链后整特性无消费者
    3. interface-display.vue：im 开关（script+template）+setting.vue 复制配置 im 行——同一特性在设置面板的残留
    4. external/ 路由目录整体删除（仅含 ajreport/pms 两分享页，import.meta.glob 目录空转安全）+permission.ts 白名单 '/pms/kb/document/share' 行+publicRouteNames 'ReportAjShareLink' 条目
    5. biz-*-enum.ts 16 个孤儿枚举删除+constants/index.ts 聚合桶 19→3 行（保留 infra/system/dict）——保留代码零引用实证后删
    6. home/index.vue 快捷入口 5 张死链卡片（商城/AI/ERP/CRM/IoT→仅留首页）+项目卡片 yudao-mall-uniapp 一项（演示数据指涉已裁模块）
    7. demo03（erp 主子表演示页）：views/infra/demo/demo03+api/infra/demo/demo03 双侧删除（demo01/02 与 erp 无关保留）——词界 grep 唯一非生成目录真实命中，属 spec"17 模块"名义范围外的裁剪模块联动数据
    8. login-form.vue 外包咨询二维码链接删除（static.yudao.iocoder.cn 死链指涉）+router-helper.ts 注释三处 ajreport 排除规则与示例路径改写（glob 排除清单指向已删目录，一并失效）
    9. **（复审 P3 修复回填）** locale 孤儿键 4 行删除（zh-CN/en 双语 openChat/imIcon——IM 特性摘除后翻译键零消费者）+permission.ts publicRouteNames 空集合与守卫分支整体摘除（external 分享页机制消亡后死代码）
  - **tags-view 保留确认**：骨架 8 目录整体保留（框架层 7 文件因断链修复有触碰——见上"断链修复实录"，均为摘被裁模块引用，保留功能零删改），tags-view 随基座继承（T001 走查已见渲染），pending-rules #23 本任务销项 ✓。
  - **实施偏差登记（2 项，均如实）**：①tasks 内容 1 预告的 external/ 子目录下 ajreport/pms 实测为 `src/router/routes/external/` 独立目录（非 modules/ 子目录）——处置等价（删除），路径表述以实态为准；②store/modules/bpm 首查 ls 红为相对路径计算错误（cd 深度差一层），目录实际存在已删——无实质偏差。
  - **main 归位插曲（本任务前置择机重试成功）**：github.com 冷窗口恢复 → stash 裁剪改动 → main merge --ff-only 711d1caa（PR #134）→ 回分支 rebase → stash pop 恢复 3,258 删除态完好，ts:check 复绿确认。

  内容（plan 方案 5+裁剪顺序纪律）：
  1. **先删引用后删目录**（社区实证纪律，反向操作断链报错时源码不可恢复）：①删 `src/router/routes/modules/` 下被裁模块路由文件（快照实测 14 个：ai/ajreport/bpm/crm/fms/hrm/im/iot/mall/member/mes/oa/pay/pms.ts，external/ 下 ajreport/pms 同查）→②删 `src/store/modules/bpm/`（simpleWorkflow.ts）与 `src/store/modules/mall/`（kefu.ts）→③`ts:check` 断链兜底修复（删对应组件注册/工具引用——社区实录的 DiyEditor/ToolHeader 经我方快照核对不存在，断链面以我方 grep+ts:check 实测为准，禁恢复被裁模块——spec Edge Case ③ 纪律）→④删 `src/views/` 与 `src/api/` 双侧 17 同名目录
  2. 保留骨架（plan 方案 7）：system/infra/home/login/profile/error/redirect/iframe+全框架层——只删被裁模块引用，不动保留代码任何行（Karpathy 原则 3 手术边界）
  3. tags-view 保留确认（pending-rules #23 销项——基座自带 keep-alive 标签栏，确认保留即可）：T001 走查登录后确认标签栏渲染，本任务完成后在 pending-rules 勾销
  4. a11y 继承（FR-011）：EP Menu 原生键盘可达，无动作项——T008 走查时键盘 Tab 导航回归断言一次
  5. **计数勘误注记**：spec/plan/ADR 004 称"18 个模块"实为 **17 个**（views 25 目录−保留 8 骨架=17；api 侧同名 17；spec L26 括号列表数一数也是 17 个名字）——继承性计数错误，本任务以实测清单为准；归档时 open-facts/CHANGELOG 登记更正，避免 004 沿用

- [x] T003 菜单数据 SQL 清理 → verify: SQL 语句文本呈**用户人工确认后**执行（宪法 Must Never #2——DB 数据删除闸门）+ agent-browser 登录走查 console"未找到视图组件"报错 194→0（SC-003/FR-004，PoC 基线 194 条）+ 菜单渲染走查截图或实录          <!-- blocked by: T002 -->

  **verify 实录（2026-12-26，implement）**：
  - **基线勘误（CODEBUDDY §4.7 以实态为准）**："PoC 基线 194"不可验——PoC 报告（PR #128）grep 零命中该数字；本任务 implement 时以 playwright-cli 实测登录后 console 计数重锚：**删前 676 条**（登录 10 秒窗口累计，`temp/console_*.log` 留档后随 temp 清理）。194 实为 eam 模块 component 行数（探索发现），属历史登记数字误植。
  - **删除范围口径（用户拍板：闭包口径）**：不可解析叶子+子树闭包+死目录收拢=25 个闭包根（18 个被裁模块菜单根——对应 views 侧 17 个模块目录，ai1/ai2 菜单根各自独立；复审 P2 勘误构成自洽）。超出任务文本"17 模块"名义范围：**eam(12940,1,032 行)/cms(1637,294 行)两模块 views 从未进基座**（菜单数据却随 000 T4 全量导入）+ eam 外围 workbench(22429)/chart-center(22430) + infra demo03 三页(536/549/555)——只删 17 模块 console 不归零，闭包口径是 SC-003 唯一达标路径。
  - **意外发现：8 行保留功能 component 数据错位（UPDATE 修正而非删除）**：上游种子数据的 component 路径与基座 views 实际目录不符（kebab 化/camelCase 拆双层：`system/operatelog/index`→`system/operate-log/index`、`system/tenantPackage/index`→`system/tenant/package/index` 等，id 21/22/86/89/182/187/195/565）——这些行属保留功能，删则误伤 admin console，修正后功能页正常解析。删前首条 console 报错正是"租户套餐"（id 182），佐证修正必要性。
  - **执行实录**：双备份表先建（`system_menu_bak_t003` 3,507 行/`system_role_menu_bak_t003` 6,519 行，保留至 T008 终验后处置）→ 用户人工确认（"必须充分深入理解全面后可以执行"）→ UPDATE 8 行 + 事务内递归 CTE DELETE：**menu 3,312 行删除（3,507→195）**、**role_menu 4,266 行悬空清理（6,519→2,253）**、孤儿核对=0。
  - **口径偏差登记（41 行，均无害）**：实际删除 3,312 vs 脚本预期 3,271——差 41 行=①停用行（status=1 的被裁模块页，脚本语义只建模 status=0 报错面，SQL 物理子树不区分）②挂被删父行下的 t3 按钮（物理随父删除正确）。逐 id 比对留档 `temp/actual_deleted.txt`。
  - **缓存清理**：Redis 权限缓存 4 键（menu_role_ids×2/permission_menu_ids×2）DEL 后重启后端（SQL 直删绕过 @CacheEvict 的补偿动作，走查栈口径见 T001 实录③）。
  - **SC-003 终验**：playwright-cli 复登录走查 console"未找到视图组件"=**0**（唯一残留 ERROR 为 hm.baidu.com 统计脚本 Permissions policy，与菜单无关）；菜单树渲染干净（首页/作者动态/双文档外链/系统管理/基础设施——被裁模块目录全消失）；系统管理子菜单 12 项全渲染（租户/用户/角色/菜单/部门/岗位/字典/消息中心/审计日志/OAuth 2.0/三方登录/地区管理）；截图 `temp/t003-after-cleanup.png`（收尾随 temp 删除，截图结论以本实录为准）。
  - **走查通道降级实录**：agent-browser 登录走查时 daemon 挂起（snapshot 60s+ 无响应，2026-12-17 同型前科）→ 60s 止损 close → 降级 playwright-cli（001 惯例通道）；playwright-cli 每命令间 session 会断，登录+断言流程须单命令串联闭环。
  - **tenant_package 悬空登记（不清理，跟随上游设计）**：`system_tenant_package.menu_ids` JSON 列引用被删菜单 id 悬空——芋道官方"迁移模块"文档与本地 vendored 源码（`PermissionServiceImpl.processMenuDeleted` 只清 role_menu）均不触碰该表；悬空无安全/功能影响（权限查询 join system_menu 过滤 deleted，套餐经 UI 编辑时按有效菜单重建）。影响面仅租户套餐管理页显示。
  - **重灌核对**：application-local.yaml 无 spring.sql.init、Quartz initialize-schema=NEVER → **无自动重灌**（000 T4 手动导入实态）；重灌=重放 `server/sql/mysql/ruoyi-vue-pro.sql`（幂等 DROP+CREATE，还原"SQL 文件态"3,507 行——注意 live role_menu 曾漂移至 6,519，文件态为 2,386）。
  - **留档**：`web/sql/menu-cleanup.sql`（完整脚本：注释头含前置条件/重灌说明/tenant_package 登记/否决理由 + 8 UPDATE + 递归 CTE DELETE + post-check 清单）；`web/UPSTREAM.md` 槽位行改写指向该文件（T002 实况同段落补齐）。
  - **实施偏差登记**：①SQL 文件中 DELETE 用物理递归子树（含 status=1 行），脚本语义集只含 status=0——两口径差 41 行已如上登记；②生成脚本 `temp/gen-delete-set.js` 模拟前端解析语义（后端 AuthConvert:54 removeIf(BUTTON)/前端 router-helper findViewComponent 四态+模糊 includes），断言三重（17+2 模块根落网/删后零残余/幸存者零误删）后产出删除集，任务收尾随 temp 删除。

  内容（plan 方案 6）：
  1. 编写双表 DELETE 语句：`system_menu` 被裁模块行（component 路径指向被裁 views 目录）+ `system_role_menu` 关联行（不清理则 menu_id 悬空——快照关联表实况+社区裁剪实录双确认）；语句留档（`web/UPSTREAM.md` 或独立 SQL 文件 `web/sql/menu-cleanup.sql`）
  2. 菜单重导脚本留档（上游发版对照时重放——`system_menu` 全量 INSERT 备份语句，从 000 T4 SQL 导入源提取）
  3. 重灌核对一行：我方 server 为手动 SQL 导入（000 T4 实态）无 `spring.sql.init` 重灌机制——核对 server application-local.yaml 无 sql.init 配置即可
  4. 对比方案否决理由留档：前端路由注册容错过滤——遮掩根因（菜单数据与代码事实漂移永续存在），SQL 清理可逆且根治（SC-003 验收唯一路径）

### Phase 3 治理接续

- [x] T004 scan_hex_colors 适配 → verify: 红绿两态实录（临时夹具加非白名单 hex → exit 1 → 删夹具复绿——T002 夹具同款纪律，002 T005 惯例）+ `node checks/run_all.js` exit 0          <!-- blocked by: T002 -->

  **实施偏差登记（2026-12-26，方案改道——用户当次指令拍板，C-2n 双官方轨+脚本守卫）**：原登记"scan_hex_colors.js 适配 .vue"经成熟生态调研（Polaris/Carbon/Primer/antd 社区——成熟系统全部 stylelint+ESLint 双轨）后改道为 **色值执法双轨化**：stylelint 轨（官方 `color-no-hex`，管 .vue style 块+.css/.scss）+ ESLint 轨（核心 `no-restricted-syntax` hex 选择器 + 官方 `vue/no-restricted-syntax`，管 .ts/.tsx/.vue script/template 表达式）+ **scan_hex_colors.js 零改动**（转任治理 job 零依赖守卫——checks job 不装 node_modules，ESLint/stylelint 在治理 job 跑不了，脚本守卫纵深防御）。原内容 1-4 全部由双轨承载：①扫描面 .vue 由两官方轨覆盖（AST 精度取代正则）；②EP 变量族豁免无需机制化（16 处 CSS 变量定义行形态的 hex 命中全在 login/index.vue 与 styles/ var.css——均已被文件级豁免覆盖；复审 P2-2 更正：原口径 `--el-*` 前缀计数写混，var.css 的 `--el-` 定义行 26 处亦在 `src/styles/**` 豁免内）；③白名单重映射已由 PR #137 完成、终态由双轨豁免清单承载；④T005 落位后 `src/styles/**` 已预留（styles/ 整目录豁免）。spec.md 场景 1 括号注"scan_hex 白名单适配 .vue 后零红"字面口径不符（spec 冻结件不动），Given/When/Then 本体（run_all 四引擎绿+CI 三步绿）成立，T008 收敛表如实注明。

  内容（改道后实态）：
  1. `web/stylelint.config.js`：rules 增 `'color-no-hex': true`（SC-001 style 块面）
  2. `web/.stylelintignore`：+12 vendored 文件 + `src/styles/**`（文件级枚举=我方/vendored 边界）
  3. `web/eslint.config.mjs`：hex 执法块（核心+vue 两块）+ 13 文件 vendored 豁免块（import 纪律常量复用防漂移）
  4. `web/UPSTREAM.md` 三处 vendored 配置修改登记；豁免死键=advisory watch 例行核对项

  **verify 实录（2026-12-26，implement）**：
  - **stylelint 轨校准**：规则落位后无 cache 实跑红面 **81 处/恰好 12 文件**——与静态预测 12 文件清单逐一吻合（86→81 差=同行多 hex 聚合口径，AST 报告粒度差）；豁免落位后复绿（81→0）。
  - **ESLint 轨校准**：执法块落位后无 cache 实跑红面 **135 处/13 文件**（核心 108+vue 27）——预测整值口径 123 处/15 文件，差异归因：①`color="#fff"` 组件 prop 静态属性与 UnoCSS `bg-[#fff]` 任意值类名=**AST 已知盲区**（属性字符串非表达式容器，如实登记为检测面边界，与 rgba() 函数色值同登记级）；②util.ts 实跑 10 处真 hex（EP captcha 调色板数组——推翻"&#039; 实体假阳性行"旧注记的该文件预期，PR #137 白名单本就在豁免它）。豁免清单按实跑 13 文件修正后复绿。
  - **红绿夹具五断言**（新建临时文件后逐轨断言再删，git status 确认仅 3 预期文件改动）：A（style 块 hex）stylelint 红 ✓；B（script hex）ESLint 红 ✓；C（template 表达式 hex）vue 规则红 ✓；D（.ts hex）ESLint 红+**scan_hex 守卫同步红**（双保险实证）✓；豁免反证（app.ts 探针 hex→eslint 不红→cmp 逐字节还原）✓。
  - **终验**：`cd web && corepack pnpm lint` 三件套 exit 0；`node checks/run_all.js` exit 0（agentsmd-lint 100/A、doc_consistency 0 warning、scan_hex 守卫 269 文件 0 处、design-md-lint 降级 warn 属既定形态）。
  - **"每任务新会话"豁免**：本任务规划与实施同会话完成（用户讨论中明示连续推进，T001-T003 同先例）。

- [x] T005 002 token 平移与 DESIGN.md 机制段改写 → verify: agent-browser 走查固定四点（①菜单渲染与主题色生效 ②标签栏正常切换 ③设置面板打开无错 ④深色模式切换四点各一眼无视觉割裂——防"目测"空转的固定走查点清单）+ `node checks/scan_hex_colors.js` exit 0 + `node checks/run_all.js` exit 0          <!-- blocked by: T004 -->

  **verify 实录（2026-12-26，implement——用户两轮网络调研令+四项拍板：主色 B #1677FF/值差异登记待裁/vendored 残留仅改联动项/本会话单任务）**：
  - **调研定形（用户令"充分调研成熟规范"后两轮）**：EP 官方 WARNING——运行时改 `--el-color-primary` 不带动 light-3/5/7/8/9+dark-2（编译期字面量）；本地基座双轨机制逐行核实（比 gitee master 新）：默认轨事实源=var.css `html:root`/`html:root.dark` 双块字面量（选择器优先级压 EP dist，与官方 Theme Editor 导出同构），自定义轨 `customThemeParts` 守卫+`setPrimaryLight()` mix 重算+`setAllColorRgbVars` 零改动保留。方案=随基座 var.css 机制（乙 SCSS 编译期/丙运行时伪装自定义/vben 桥接层三案否决——理由见 decisions.md 2026-12-26 条）。
  - **派生值生成（红锚双保险）**：temp 脚本复用基座 `mix()` 公式（utils/color.ts:108），先以 #409eff 代入再生 12 值与 var.css 现值**逐位一致（14/14 OK，公式同源证明）**，再产出 #1677FF 12 值——亮 #5ca0ff/#8bbbff/#b9d6ff/#d0e4ff/#e8f1ff/#125fcc、暗 #1559b9/#15468a/#15325b/#142843/#141e2b/#4592ff。
  - **落位**：var.css 双块 14 行替换（`:122-129`/`:143-150`）；app.ts 四处（elColorPrimary/两处 RGBA(22,119,255,0.1)/两处 fallback/注释行）；setting.vue swatch 首项 #409eff→#1677ff。UPSTREAM.md T005 段登记全部修改+已知残留四项（operate-log Tag 色/home 图表色/PREDEFINE_COLORS/tags-view mask SVG fill——**调研修正：mask 场景 fill 仅贡献 alpha 形状非渲染色**，可见色由 background: var(--el-color-primary) 承担）+EP ≥2.14.10 升级时 -rgb 前瞻注记。
  - **DESIGN.md 机制段改写**（值不变通道重写，11 处）：frontmatter description EP 化；色彩策略段主色拍板落位（#1677FF，AA 4.10:1 缺口如实保留，A1-A3 候选留档）；Colors 消费通道 useToken→EP 变量族+双轨说明；Components 节 React 范式（ProTable/AvatarDropdown/useApp().modal）→EP 等价（ElTable/基座 ToolHeader/ElMessageBox）；Do's 图标与执法口径 EP 化；顶栏溢出事故纪律保留为通用教训（antd→容器行高继承通用化）；login-canvas/card 失效锚（web/src/theme/global.css React 路径）标注 v8 意图留档待 004+ 重锚；**换轨已知差异登记表三项**（圆角 6vs4/语义色 antd 值vs EP 值/hover 算法——用户拍板登记待裁，004+ 首批真实页面视觉批次与 FR-005/FR-019 同批）；token 消费链落位说明（var.css 桥接=令牌实现单一事实源+本文件文档级令牌源——CSS-first 三层规范）。
  - **意外发现修复（P2 漂移，T001 遗漏）**：`@google/design.md` devDep（0.4.0，002 PR #99 装入）在 T001 基座 package.json 覆盖时被冲掉——引擎 3 自那以后本地一直降级 warn（run_all 输出"不可用"），PR #133/#140 复审均未发现。本任务恢复（002 既有管线恢复非新依赖，安全豁免面）+`pnpm install` 后引擎 3 全量生效验证。
  - **验证全绿**：typecheck（36.6s）✓；lint 三件套 ✓；check:api ✓；scan_hex 269 文件 0 处 ✓；run_all exit 0（agentsmd-lint 100/A、doc_consistency 2 warning 均为 C10 改码提示——package.json 恢复 002 依赖非命令变更/scan_hex 纯头注对齐，commit 说明承载；引擎 3 **全量直调通过 0 error**，contrast warn=已知 #1677FF 4.10:1 缺口如实保留）✓。
  - **走查（agent-browser 降级实录+playwright-cli 四点全过）**：agent-browser open daemon 挂起（2m36s 无输出，2026-12-17/T003 同型前科）→60s 止损 close →降级 playwright-cli（001 惨例通道；**每命令 session 断，全流程单命令串联闭环**——T003 实录同款纪律；多行 eval 会断行改单行化）。登录（租户 combobox DOM click 链）后四点：①主色断言 `--el-color-primary`=**#1677ff**+light-3=**#5ca0ff**（工作台 getComputedStyle 直读）+菜单树干净渲染（T003 后形态）②标签栏 6 项渲染、系统管理→用户管理路由切换、active 标签=用户管理（/system/user）③设置抽屉打开无错（项目配置按钮 role 定位；系统主题/布局/水印区块在；**主色 swatch 首项=rgb(22,119,255)=#1677FF** ✓）④暗色块生效（dark class 直验：pri=#1677ff light3=#1559b9 dark2=#4592ff——与脚本生成值逐位一致）。console 唯一残留错误=hm.baidu 统计+unisvg 外网图标 404（登录页残留外部资源，非主色改动引入）。
  - **顺手项**：pending-rules #25 销项（scan_hex 头注对齐守卫实态）✓；#21 注记 B 拍板不销项（AA 缺口+A1-A3 留档，切换点改 var.css）✓；decisions.md 主色拍板流水 ✓；tasks.md 状态行 3/9→5/9（漂移修复）✓。
  - **实施偏差登记（2 项，均如实）**：①原计划 tags-view.vue:766 mask SVG fill 属"主色联动项须改"——调研证伪（mask fill 不参与渲染色）改登记不改，**修正于实施前**（计划文件 2026-12-26 调研终版）；②走查④"深色模式切换"以 dark class 直验 CSS 变量族承载（变量值逐位断言），抽屉内暗色切换按钮 UI 交互未单独走查（暗色视觉无割裂由变量族一致性保证，T008 终验 SC-005/FR-006 将全量回归）。

  内容（plan 方案 9 治理面+主色决策点）：
  1. **主色拍板（任务内用户决策点）**：EP 基座默认 `#409eff`（快照 src/store/modules/app.ts:183 实锚——**plan 方案 9"#1677FF 与 EP 主色一致"为表述错误**，评估报告 §4 该表述属 antd-pro 列，按 CODEBUDDY §4.7 以代码为准）；三选一（均为单点 `elColorPrimary` 切换）：A. 沿 EP 默认 #409EFF ｜ B. **#1677FF（antd 蓝，4.10:1 对比度优于 #409EFF 的 3.02:1；002 设计系统本就抄 antd 默认值——用户 2026-12-25 调研轮已表意向）** ｜ C. 调色候选 A1 #275BA5/A2 #2361B8/A3 #206AC5（002 归档移交）。拍板结果同步 DESIGN.md 与 002 归档移交的调色决策待办（pending-rules #21 若选 C 则销项）
  2. DESIGN.md token 值→EP 变量族映射（`--el-color-primary` 族等）：002 本就抄 antd 默认值，值不变机制重写（评估报告 §4 实锚）；机制段改写（React `theme.useToken()` 通道→EP CSS 变量族通道）；002 遗留的 4.10:1 主按钮已知缺口随主色选择闭合或转移（选 B/C 则 C 系列候选已验证 4.5:1+）
  3. token 平移落点：按 002 惯例新建 token 定义文件（如 `web/src/styles/tokens.ts` 或并入基座 `src/styles/var.css`——落位时按基座样式体系定，T004 白名单回填终路径）
  4. 002 归档移交项衔接：FR-005 Switch 文字通道+FR-019 四态差距为 004+ 新页面约束起点（非本任务范围，DECISIONS 留档）

- [x] T006 nutrition/ 落位预留 → verify: `ls web/src/views/nutrition/`（README.md+五子目录存在）+ README 内容走读（含 004+ 各功能落位规则与菜单驱动动态路由机制说明）          <!-- blocked by: T002 -->

  **verify 实录（2026-12-28，implement——用户明示"先完成 T006 然后与我讨论"，同会话执行豁免同 12-26 先例）**：
  - 目录实态：`ls web/src/views/nutrition/` = README.md + profile/tags/measurement/survey/food-composition 五子目录（各含 .gitkeep）。
  - README 走读：004+ 落位规则（五子目录×PRD FR 锚映射表）+ 菜单驱动机制说明（system_menu SQL 脚本化插行+generateRoutes 动态注册，import.meta.glob component 路径逐字一致——T003 8 行错位先例注记）+ 红线注记（营养字段建模挂 [fact:data-source] 归 004，本目录现阶段零业务代码）。子目录建议方案与 plan 方案 13 一致。

  内容（plan 方案 13-14）：
  1. `web/src/views/nutrition/README.md`：004+ 各功能落位规则（profile/tags/measurement/survey/food-composition 五子目录建议）+ 菜单驱动机制说明（后端 system_menu 插数据+permissionStore.generateRoutes 动态注册——004+ 新页面=menu 表插行+views/nutrition/ 落文件）
  2. 五空子目录（.gitkeep 占位）——不建任何页面/组件/字段（spec 非目标红线：营养字段建模挂 [fact:data-source] 闸门归 004）

### Phase 4 治理联动

- [x] T007 15 文件治理联动 → verify: `node checks/run_all.js` exit 0（C1-C13 全绿——须在 T004/T005 完成后执行，EP 基座 .ts 文件含 hex 与 DESIGN.md 机制段未改写前 run_all 必红）+ ADR 004 后果⑤清单逐项勾（implement 时以实际未完成项为准——PR #129/#130 已完成部分核对排除；CI frontend job 项由 T001 内容 6 承载，本任务只核对不重复改）          <!-- blocked by: T005（run_all 依赖 scan_hex 适配与 DESIGN.md 机制段就位；T001-T006 其余项不依赖可先行起草，执行以 T005 完成为闸） -->

  **verify 实录（2026-12-28，implement——用户拍板"本会话直接执行"豁免每任务新会话，T006 12-28 先例同款；拆两批 PR：批1 纯文档简化复审+批2 品牌清理全流程复审；五路网络调研修订计划——芋道官方迁移模块 SQL 模式/AGENTS.md 生态共识/Keep a Changelog 规范）**：
  - **ADR 004 后果⑤清单逐项核对结果（核心发现：大半已被 12-26 漂移治理轮与 T002/T005 顺带完成）**：
    1. ADR 002 增补翻案注 ✅ 已完成（002 状态行+决策链 :64 翻案注，2026-12-25）
    2. constitution Tech Stack ✅ 已完成（:39-41 Vue3 口径，PR #129）
    3. CODEBUDDY §2/§3 ✅ 已完成（12-26 漂移治理轮——含后端起服口径回填）
    4. frontend-web.md 全文重写 ✅ **本任务批1 承载完成**（38→44 行：§1/§5 换 Vue3/EP/vue-tsc/80 端口实态；§3 契约纪律沿用+删 zod 行；新增 §6 高频机制三条——菜单驱动路由/色值执法双轨/vendored 边界；头部警示行删除）
    5. DESIGN.md 机制段 ✅ 已完成（T005 承载）；pending-rules 销项核对：#23 tags-view ✅ T002 销项、#21 调色注记 B 不销项（拍板留档）、#49 jsx-a11y ✅ 12-25 作废销项
    6. decisions.md ✅ 已完成（2026-12-26 前端基座选线条目 ：110）；pending-rules #5 表述已随 12-25 顺延注修正
    7. CHANGELOG 换轨总条目 ✅ **本任务批1 补齐**（Unreleased 段 Changed——ADR 004 综述+T001-T005 一句话带过指向本实录）；README 目录地图 ✅ 已完成（12-26 漂移治理）
    - CI frontend job 项 ✅ T001 内容 6 承载（node 22→24 映射核对，无重复改动）
  - **批1 额外交付（非后果⑤原文，计划拍板纳入）**：UPSTREAM.md 暗黑导航栏已知行为登记（待办 #48 销项）+ vendored 品牌残留有意保留清单注记锚（四项保留原因表——批2 品牌词 grep 残留归因的核对表）；CHANGELOG 条目如上。
  - **批2 承载（PR #144 并入③④+待办 #24 A 类扩项并入——执行实录见下方批2 段）**：A1/A2/A5-A8 模板清理+DocAlert 本地 .env+A3 跳过拍板（logo 非治理债务）+DB 侧③外链菜单 SQL/④租户全字段（用户逐项确认）+品牌词 grep 断言+走查。
  - run_all：批1 后 exit 0（agentsmd-lint/doc_consistency/scan_hex/design-md-lint 四引擎绿）——批2 完成后复跑维持。

  内容（ADR 004 后果⑤+plan 方案 11，独立任务承载防 vendor PR 臃肿）：
  1. ADR 002 增补注记（决策 2 已被 ADR 004 翻案——增补指针）
  2. constitution.md Tech Stack 段核对（PR #129 已改，核对残留）
  3. CODEBUDDY.md §2 目录地图+§3 构建命令（含 :6 滞后表述收口："003-营养口径底座"→"003-frontend-base"）
  4. `.codebuddy/rules/frontend-web.md` 全文重写（React/antd 通道→Vue3/EP 基座通道）
  5. DESIGN.md 机制段（T005 承载，本任务核对）+ pending-rules 三条销项（#23 tags-view/T002 承载；#21 调色/T005 承载；jsx-a11y 随 React 弃用已作废核对）
  6. memory/decisions.md 补 2026-12-25 前端基座选线条目（ADR 004 落地流水）+ pending-rules #5 里程碑条目尾部"003 营养口径底座"过时表述修正
  7. CHANGELOG.md 前端换轨条目+根 README 目录地图核对

  > **提前完成注记（2026-12-26 漂移治理轮，PR 待号）**：内容 3 的 CODEBUDDY §2 web 行/§3 命令口径（React 残留清理+后端起服回填+环境行实态）与内容 6 的 decisions.md ADR 004 索引行已由独立文档漂移治理 PR 提前完成（用户指令"审视过时性与漂移进行更新"驱动）；frontend-web.md 头部警示行已加（内容 4 的止血最小形态，**全文重写仍归本任务**）；context-injection.md:84 React 口径同步修正。T007 执行时按剩余项核对：内容 1/2/4 全文重写/5 销项/7 CHANGELOG+pending-rules #5 表述。

  **verify 实录·批2（2026-12-28，implement——品牌清理 PR #144 并入③④+待办 #24 A 类扩项；用户两拍板：③删 3 行/④租户名"山东国康"）**：
  - **DB 侧（宪法 DB 闸门全链：SELECT 预览呈用户逐项确认→三张备份表→事务执行→post-check）**：③外链菜单 DELETE 3 行（194 作者动态 https://www.iocoder.cn /347 Boot 文档 /348 Cloud 文档——T003 后幸存全部 http 外链）+system_role_menu 关联 1 行；④system_tenant id=1 name "芋道源码"→"山东国康"（DESCRIBE 实锚：本快照 2026.11 **无** system_title/logo_url 品牌字段族——调研发现的字段属更新版，name 为唯一品牌字段，全字段核对结论如实）。全库 path LIKE 'http%' 归零；Redis 无权限缓存键（后端停机态执行，起服从 DB 重建免 DEL 补偿——T003 同场景需 DEL 的差异如实登记）。SQL 留档 `web/sql/brand-cleanup.sql`（备份表×3 留至 T008 终验后处置）。
  - **模板侧（A1/A2/A5-A8+DocAlert）**：A1+A2 index.html meta keywords/description 换膳食营养口径+lang zh-CN（curl 直读断言 200+`<title>膳食营养分析系统</title>`+`lang="zh-CN"`）；A5 login-form.vue 萌新必读 ElDivider+三条 iocoder ElLink 删除；A6 user-info.vue toDocument+菜单项+openWindow 孤儿导入删除；A7 service.ts 901 弹窗剥离 iocoder 教程链接+"5 分钟搭建本地环境"上游导流文案（保留演示模式核心提示——locales errMsg901 无品牌词不动）；A8 footer ©2021→©2026；DocAlert 本地 `.env` true→false（37 页组件行不删——env 开关隐藏渲染，vendored 最小 diff，fork 生态共识）。A3 跳过（拍板：logo 属品牌资产非治理债务）。本地 `.env` 另同步 `VITE_APP_DEFAULT_LOGIN_TENANT` 芋道源码→山东国康（登录预填与 DB 拍板值一致，不入库零 diff）。
  - **品牌词 grep 断言（verify 级，改后清点）**：src/+index.html 排除 api/types/ 后 69 处——**非注释用户可见面=0（env 开关生效+演示归因口径下——复审 P2-1 修正：DocAlert 归零依赖本地 .env false+dev/build 均走 env.local 模式两前提；入库 .env.example 已同步 false，.env.dev/.env.test/.env.stage/.env.prod 无此键但当前零构建路径触及）**；残留归因四类全拍板保留：①DocAlert×37 文件组件行（env false 隐藏渲染）②skywalking iframe 第三方演示服务（非品牌字面量）③push-form docUrl×2（system 模块演示数据）④注释级溯源×15（F 类）——注记锚=web/UPSTREAM.md"vendored 品牌残留有意保留清单"。
  - **三绿**：typecheck（24.7s）/lint 三件套/build 全 exit 0。
  - **登录链走查（curl 通道——agent-browser daemon 第 4 次同型前科+playwright-cli 沙箱拦截用户拒绝，静态断言闭环先例 PR #144 同款）**：POST login 200（tenant-id 1=山东国康）→token 获取→get-permission-info 200→**菜单树外链 0**（顶层仅系统管理/基础设施+前端静态路由首页 dashboard.ts——"首页"非 DB 菜单行属前端静态路由，T003 实录中首页与外链并列表述的实态澄清，登录跳 /index redirect 不受影响）。console 零报错断言由 T008 终验 playwright 全量走查承载（本批静态断言覆盖菜单数据源+模板产物）。
  - **run_all**：exit 0（四引擎绿，scan_hex 268 文件 0 处）。
  - **销项**：pending-rules #24（品牌残留清理全项）/ #48（暗黑导航栏登记，批1 承载）✓；UPSTREAM.md T007 品牌清理段+brand-cleanup.sql 留档。
  - **实施偏差登记（2 项，均如实）**：①A7 实施时发现 901 弹窗不止文案——含 iocoder 教程链接+上游导流两行 HTML（用户可见），删除处置超出原登记"核对是否含品牌词"口径，属同一对象整块核对纪律的执行；②菜单接口返回 2 项（非 T003 走查时 5 项）——差异=批2 删的 3 行正是 T003 后幸存外链（194/347/348），首页本就不在 DB 菜单（前端静态路由），非回归。

### Final Phase 收敛与归档

- [x] T008 终验收敛检查 → verify: 收敛表 11 行零"待验"+ `node checks/run_all.js` exit 0 + SC-001~005 全量终验实录          <!-- blocked by: T001-T007 全部；暗色 bug 修复（PR #151）先行合并后执行——用户拍板"修完再 T008" -->

  **verify 实录（2026-12-28，implement——用户三拍板：走查通道 agent-browser 优先+降级/备份表终验绿后 DROP/本会话连续执行）**：
  - **前置：暗色导航栏 bug 修复先行（PR #151，用户翻案"登记不改"方案 A 拍板修复）**——`app.ts` 两处接线（`setCssVarTheme` 暗色守卫 `darkYields`+`setIsDark` 补重渲染）；红绿实录+独立证伪复审（P2×2 当 PR 闭环：顶导布局派生菜单让位+工具栏守卫同步）+核记 PR-151.md 全流程档。走查通道降级第 3 形态：playwright-core 全局 npm+系统 Chrome 库级脚本（agent-browser daemon **第 5 次同型挂起**+Chromium 网络探测被沙箱拦用户拒）——T003/T005 走查通道纪律的库级等价物，登录链/色板 aria-label（color-radio-picker.vue:53 原生 button）/tags-view `v-tags-view__link` 均可机器断言。
  - **SC-001 三绿回归**：typecheck 19s ✓ / lint 三件套 ✓ / build 26s ✓（PR #151 验证链内复跑）。**SC-002**：`find src -type f | wc -l` = **522**（T002 实测 560，后续 tongji 移除+孤儿资产清理+PR #151 零增删文件——演变如实入表；锚 ≤1,200 达标）。**SC-003**：走查全程 console"未找到视图组件"=**0**（唯一 console error 为无关 403 资源加载）。**SC-004**：run_all exit 0（四引擎绿，PR #151 复跑）+ CI 五 job pass（PR #151 远程实录：前端管线 54s/后端构建 1m24s/工作流自审/治理/秘密扫描）。**SC-005/FR-005 keep-alive**：用户管理搜索框（placeholder 实锚"请输入用户名称"）填标记 `T008_KEEPALIVE_MARKER` → 切首页标签（`v-tags-view__link`）→ 切回 → **标记保留**（PoC 断言回归 ✓）。
  - **走查终验 15 项全 PASS**（temp/t008_walkthrough.mjs，收尾随 temp 删）：FR-001 登录回归（山东国康+admin/admin123 → /index+动态菜单 57 项渲染）/ FR-006 四能力（主色 #1677ff→#5b5bd6 即时生效+还原/暗色 html.dark+**修复回归：干净态导航栏 `rgb(17,24,39)`=#111827**/水印节点 `Symbol(watermark-dom)` 即时生效——interface-display.vue:222 文本输入框触发非开关/布局切换操作完成）/ 暗色刷新持久化 / FR-011 键盘 Tab 可达菜单项（25 步内命中）/ skywalking iframe src=`http://skywalking.shop.iocoder.cn/`（**路由实锚 `/infra/monitors/skywalking` 三层**——直访二层路径 404 属菜单挂载结构而非缺陷；第三方站点内容可达性记录性走查）。
  - **静态终验**：FR-003 词界 grep 仅 `src/api/types/` 生成目录白名单命中 ✓ / FR-007 `git ls-files 'web/.env*'` 恰 5 文件+敏感字段全占位符 ✓ / FR-009 nutrition/ 骨架（README+五子目录）✓ / FR-010 UPSTREAM.md 溯源字段 ✓。
  - **DB 备份表处置（宪法 DB 闸门：SELECT 计数呈用户确认→DROP→归零复核）**：五表（menu_bak_t003 3,507/role_menu_bak_t003 6,519/menu_bak_t007 3/role_menu_bak_t007 1/tenant_bak_t007 1）DROP 完成，`information_schema` 残留=0。双保险核对：web/sql/menu-cleanup.sql+brand-cleanup.sql 可重放、000 T4 原始导入 SQL 在库。
  - **T007 批2 复审移交顺带项闭环**：skywalking iframe 走查如上（第三方站点，src 指向 iocoder 演示服务——品牌残留保留清单口径不变）；暗黑导航栏干净态断言 **PASS**（`#111827`——PR #151 修复后回归，UPSTREAM.md 已知行为条目已改写"已修复"口径）；T005 偏差②（抽屉内暗色切换 UI 交互）随 FR-006 暗色断言全量回归闭环。

  内容（sdd-workflow §4 收敛检查）：
  1. SC 终验：SC-001 三绿（T001 已验，回归断言）/SC-002 文件计数（T002 实测入表）/SC-003 console 零报错（T003 已验，回归）/SC-004 run_all+CI 四绿/SC-005 keep-alive 表单保活（agent-browser：用户页搜索框填标记→切首页标签→切回→内容保留——PoC 断言回归）
  2. FR 收敛表 11 行（FR-005 keep-alive/FR-006 设置面板四能力即时生效+刷新持久化/FR-011 键盘 Tab 菜单导航——故事 3 口径走查断言）
  3. 遗漏/偏差/用户豁免项如实登记（大声失败原则，002 T010 同款）
  4. T007 批2 复审移交的顺带项：skywalking 页 iframe（src 指向 skywalking.shop.iocoder.cn 第三方站点——"非品牌字面量"归因保留，页面内容第三方可控）走查顺带看一眼；暗黑导航栏干净态断言（UPSTREAM.md 已知行为条目）

- [ ] T009 归档与治理联动 → verify: `node checks/run_all.js` exit 0（C4b last_reviewed 档/C5 事实镜像绿）+ `ls docs/archive/specs/003-frontend-base/` 存在          <!-- blocked by: T008 -->

  内容（sdd-workflow §5，002 T011 同款）：
  1. `git mv specs/003-frontend-base docs/archive/specs/`（含 review-records 随目录）
  2. specs/README.md 状态段 003 归档行+004 预告行（营养口径底座——[fact:data-source] 闸门挂 data-model 相位前，顺延两轮不可再拖）
  3. 根 README.md+CODEBUDDY.md 目录地图同步（:6 头部"下一个功能"改 004）
  4. `node checks/render_facts.js --write`（事实镜像再生成）+ CHANGELOG.md 归档条目
  5. memory/decisions.md 归档一行+pending-rules 里程碑条目收口（004 specify 启动为下一步）
  6. HANDOFF.md 新段（session-close skill 配合——implement 相位多会话交接档案）

## 收敛检查（implement 末尾必做——T008 承载，2026-12-28 终验收敛）

| FR | 状态 | 说明 |
|---|---|---|
| FR-001 基座就位 | 已验（T008，2026-12-28） | 登录回归：山东国康+admin/admin123 → /index+动态菜单 57 项渲染（T001 首验+T008 回归） |
| FR-002 pnpm 统一 | 已验（T008，2026-12-28） | install/dev/build 三绿回归（PR #151 验证链+T008 复跑；T001 首验口径不变） |
| FR-003 模块裁剪 | 已验（T008，2026-12-28） | 词界 grep 仅 api/types/ 生成目录白名单命中；ts:check/build 双绿（T002 首验+T008 回归） |
| FR-004 菜单一致性 | 已验（T003，2026-12-26） | console"未找到视图组件"实测 676→0（基线勘误：194 不可验）；菜单树干净渲染，系统管理 12 子菜单全绿；口径详见 T003 verify 实录；T008 回归=0 维持 |
| FR-005 keep-alive | 已验（T008，2026-12-28） | 表单保活断言 PASS：标记填入→切首页→切回→保留（PoC 断言回归） |
| FR-006 设置面板 | 已验（T008，2026-12-28） | 四能力走查：主色/暗色/水印/布局即时生效+暗色刷新持久化全 PASS（T005 偏差②抽屉暗色交互闭环；含暗色 bug 修复回归——PR #151） |
| FR-007 env 安全 | 已验（T008，2026-12-28） | env 集合恰 5 文件+敏感字段全占位符（T001 首验+T008 回归 grep） |
| FR-008 治理接续 | 已验（T004+T007，2026-12-28） | T004 色值执法双轨+T007 治理联动收口：run_all 四引擎绿+ADR 004 后果⑤清单逐项勾；CI 五 job pass（PR #151 远程实录） |
| FR-009 落位预留 | 已验（T008，2026-12-28） | nutrition/ 骨架（README+五子目录 .gitkeep）实测（T006 首验+T008 回归） |
| FR-010 溯源登记 | 已验（T008，2026-12-28） | UPSTREAM.md 溯源字段（上游仓/commit bb3c258/引入日期）核对+本地化改动链全登记（含 T-fix PR #151） |
| FR-011 a11y 继承 | 已验（T008，2026-12-28） | 键盘 Tab 25 步内可达菜单项（EP Menu 原生语义，登记性验收） |

- **遗漏/偏差清单（T008 汇总登记，大声失败原则）**：
  1. SC-002 文件计数 560→**522**（T008 复测）——演变=tongji 插件移除（PR #144）+孤儿资产 2.3MB 清理（PR #146）+PR #151 零增删；锚 ≤1,200 持续达标，非回归
  2. 暗色 bug 修复（PR #151）**超出 003 tasks 原范围**——用户实测翻案"登记不改"拍板引入；属 T005/UPSTREAM 已知行为条目的闭环修复，收敛口径=FR-006 验证含修复后回归（十断言）
  3. 走查通道全程降级为 playwright-core+系统 Chrome 库级脚本（agent-browser 第 5 次挂起+沙箱拦截）——断言能力等价（登录/色板/标签/键盘/CSS 变量全机器化），但与 tasks.md:10 原纪律"agent-browser 优先"字面不符，如实登记
  4. T001-T007 各实录偏差 8 项（lockfile 重建/pnpm 12 approve-builds/起服路径/CI typecheck 断链/external 路径表述/闭包口径 25 根/SQL 41 行差/双轨改道/A7 超口径/菜单 5→2 项）——均已在各任务实录详档，无新增未登记项
- **用户豁免项**：
  1. "每任务新会话"纪律豁免（T003-T008 全程，用户逐次明示）——本会话连续执行 T008 含前置 bug 修复
  2. skywalking iframe 指向第三方站点（skywalking.shop.iocoder.cn）——品牌残留保留清单口径维持（PR #150 拍板），页面内容第三方可控如实登记
  3. console 唯一残余 error=403 资源加载（非"未找到视图组件"，与菜单无关）——不影响 SC-003
  4. DB 五张备份表 DROP——用户 AskUserQuestion 确认（宪法 DB 闸门过闸）
