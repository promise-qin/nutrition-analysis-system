# 前端基座迁移三线全量评估报告

> **last_reviewed: 2026-12-25**（评估报告；三线静态评估已完成，PoC 走查挂 T-E 待后端活实例）
> 性质：决策输入文档（Go/No-Go 依据）。作者：CodeBuddy 评估会话。
> 数据口径：全部来自三份本地 clone 实测（D:\poc\ 下；2026-12-25 快照）与官方文档/issue 原文，估算项标注【判断】。

## 0. 背景与用户拍板链

1. 初始诉求：芋道前端开箱能力（布局/主题/设置面板/多标签页）+ UI 组件体系 + **多标签页+状态缓存（一票必须）**；
2. 排除项（前两轮调研结论）：yudao-vue3 原地换 antd 组件库（无先例无指南，官方自己都选择五壳并行，放弃）；React 18 + react-activation（hack 实现：StrictMode 不可用/createRoot 冲突/2025-11 issue 仍报 API 失效）；
3. 本轮拍板：**现有自研手写前端（web/src 5,555 行）不要，三线统一以"引入成熟基座"形态评估**。

三线定义：① yudao-ui-admin-vue3（芋道主力，EP）② yudao-ui-admin-vben（芋道二线，AntD Vue）③ ant-design-pro V6（AntD React 官方脚手架）。

## 1. 三线静态盘点（实测数字）

基线：① D:\poc\yudao-vue3（HEAD bb3c258）② D:\poc\yudao-vben-gitee（HEAD 41978e1d）③ D:\poc\antd-pro（HEAD 75693de）。

| 口径 | ① vue3 | ② vben(web-antd) | ③ antd-pro |
|---|---|---|---|
| 仓形态 | 单仓（pnpm workspace 自指） | monorepo（5 apps + 框架包） | 单仓（umi max） |
| src 总文件 / 总 LOC | 3,806 / 621,482 | 3,033 / 590,479 | 255 / 65,470 |
| 业务页（views/pages） | 2,830 文件 | 2,731（views） | 61,793 LOC（pages，**全是示例页**） |
| system+infra 业务面 | 153 文件 / 21,716 LOC | 190 文件 | 0（需自建，对齐 001 已验收 5 页） |
| 框架核心（layout/store/router/utils/components） | 34,638 LOC | 框架层 1,104 文件 | 92 文件 / 1,740 LOC（services/components/utils/app/access） |
| 弃用基线对照 | — | — | 5,555 行（web/src） |

关键读法：
- ①②的"61 万行"含 mall/erp/crm/ai/iot 等 25 个业务域全量——**实际采纳时按芋道官方精简思路裁掉非目标模块**，有效审读面 ≈ 框架核心 3.5 万行 + system/infra 2.2 万行 ≈ 5.6 万行量级；
- ③的 6.5 万行里 6.2 万是示例页（`npm run simple` 官方通道删除），**真实框架核心只有 1,740 行**+umi 框架本身（黑盒，由 35k★ 上游维护）——审读结构上③最轻，但要**自建全部业务页**（对齐 001 验收面约需重做 5 管理页）。

## 2. 芋道 /admin-api 协议对齐度（对接成本）

| 协议点 | ① vue3 | ② vben | ③ antd-pro |
|---|---|---|---|
| 登录流（/system/auth/login + CommonResult 解包） | ✅ 原生（service.ts 实锚：Bearer/refreshToken 单飞/白名单） | ✅ 原生 | ❌ 需改 src/services/login.ts + requestErrorConfig.ts（errorThrower 适配 CommonResult） |
| tenant-id 头注入 | ✅ 原生（+visit-tenant-id 访客机制） | ✅ 原生 | ❌ 需在 request 拦截器自写（umi requestConfig） |
| 动态菜单（get-permission-info → 路由生成） | ✅ 原生（permissionStore.generateRoutes 全链实锚） | ✅ 原生 | ⚠️ umi layout 插件支持 menu.request，但权限码 access 形态需自适配 |
| 权限码按钮级控制 | ✅ v-hasPermi 指令 | ✅ v-access 指令 | ⚠️ access.ts 需改造成芋道 permissions 数组判定 |
| OpenAPI 类型管线（我方 openapi-typescript 产物） | ⚠️ 可保留但与惯例（手写 interface）双轨 | ⚠️ 同左 | ✅ 同构（pro 有 npm run openapi 生成通道） |

**结论【判断】**：①②与我们的 vendored 芋道后端是"零适配血缘"（同一作者同一协议）；③每个协议点都要写适配层，量级约 300-500 行 + 持续维护心智。

## 3. 多标签页 + keep-alive（一票项）三线实态

- **① vue3**：✅ 开箱。`src/layout/components/tags-view` 实锚（vue keep-alive 原生），设置面板 `setting/`（9 文件 1,642 LOC：三布局 classic/topLeft/top/cutMenu、主题色、灰色模式、组件尺寸、动态标题、面包屑/页签/水印开关）。
- **② vben**：✅ 开箱。框架层 `@core/ui-kit/tabs-ui`（UI 无关）+ preferences 抽屉。
- **③ antd-pro**：**结构性弱区，证据链**：
  - 多标签页官方从未内置——umi 核心开发"聪小陈"2023 年博文明说 Umi 团队无此计划，他个人做了 `@alita/plugins` 的 keepalive+tabsLayout 插件（"50 行代码"，实验性）；
  - 该插件生态**现役 bug 链**：2025-08 issue #11546（keepalive 开启后一级菜单生成无页面幽灵 tab，官方 bot 承认"已知限制，无自动修复方案"）；**2026-04 issue #11680（utoopack 新构建链下 `Invalid config keys: keepalive, tabsLayout` 配置直接不认识，被 afc163 关闭转踢给 umi 仓库）**——③线 V6 用的正是 utoopack，此 issue 直接命中其新构建链；
  - 2026 年社区实践文（CSDN）标题即"空白 Tab、幽灵 Tab、replace 后标签残留"问题集——成熟度与①②的十年 Vue keep-alive 不可比；
  - 自建路线（React 19.2 `<Activity>`）：**有一线高质量实证**——2026 年中后台实践长文（6 个静默陷阱全解：Outlet 不能混用/后台页签读不到路由/effect 重建误清状态/隐藏 DOM 被 querySelector 命中/URL 抽屉跨页签漂移）+ npm 包 `react-activity-keepalive-kit`（~130 行，LRU 淘汰 + 命令式 API，仅依赖 react≥19.2）。**可行，但属"自建 200-400 行 + 踩已归档的 6 类坑"，非开箱**。

## 4. 主题/设置面板/其他能力对照

| 能力 | ① vue3 | ② vben | ③ antd-pro |
|---|---|---|---|
| 三布局 | ✅ classic/topLeft/top/cutMenu 四种 | ✅（preferences） | ✅ ProLayout side/top/mix |
| 主题色运行时切换 | ✅ elColorPrimary + --el-color-primary-light-{3,5,7,8,9} CSS 变量族 | ✅ | ✅ defaultSettings.colorPrimary + SettingDrawer |
| 深色模式 | ✅ | ✅ | ✅ |
| 水印 | ⚠️ **设置面板有开关项但全仓无独立水印组件实现**（grep 实锚：仅 ai 模块 API 文件命中"watermark"字样） | ✅（框架层 preferences-drawer 配 watermark） | ⚠️ antd 6 原生 Watermark 组件可即时用，但无设置面板集成项 |
| localStorage 持久化 | ✅（web-storage-cache） | ✅（preferences 体系） | ✅ |
| 002 DESIGN.md token 平移 | --el-* 变量族（值可平移，机制重写） | antdv token（值可平移） | **antd token 同构**（colorPrimary/#1677FF 一致——002 本就抄 antd 默认值） |

## 5. 资产存活对照（弃用 5,555 行后）

**全保留**：server/ 全部（21 模块）；OpenAPI 黄金文件 + 契约断言测试；openapi-typescript 类型管线（纯 TS 跨框架，③同构/①②双轨可用）；002 DESIGN.md 的 token **值**（色/字体）；checks 治理链骨架（C1-C13/run_all/doc_consistency 不依赖 web 内容形态）；memory/ 知识流水；ADR 全链。

**作废**：web/src 5,555 行；001/002 React 层验收记录（走查实录/核记随归档保留作历史参考）；api/client.ts（三线各有 request 体系）。

**治理改动**（Go 后执行，估 1-2 天）：CODEBUDDY.md §2/§3；.codebuddy/rules/frontend-web.md 重写（Vue 或 umi 口径）；CI frontend job（.github/workflows/ci.yml 161 行起）；scan_hex_colors 白名单路径与 DESIGN.md 机制段；ADR 002 翻案（后果⑥存档的 Vue 证据链可取用，③线则走"React 路线延续+基座换代"的新 ADR）；Electron（渲染层技术换 Vue 则 002 论证重开）/小程序 Taro 同构（仅③保留原论证）。

## 6. 三线裁决矩阵

| 维度 | ① vue3 | ② vben | ③ antd-pro |
|---|---|---|---|
| 一票项（多标签页） | ✅ 开箱 | ✅ 开箱 | ❌ 无成熟整件（alita 插件 bug 链/Activity 自建） |
| 芋道系统页开箱 | ✅ 153 文件 | ✅ 190 文件 | ❌ 自建 |
| 后端协议 | 零适配 | 零适配 | 300-500 行适配层 |
| UI 体系 | EP | AntD（antdv 4.2.6 冻结/antdv-next 1.x 两难） | AntD React 官方主线（周发版） |
| 裁剪后审读面 | ~5.6 万行 vendor 追踪 | ~5.9 万行 + monorepo 工具链 | ~0.17 万行 + 黑盒 umi + 自建业务页 |
| 语料/AI 因子（ADR 002 硬事实） | Vue 弱 | Vue 弱 | React 最优 |
| 长期维护模式 | 追 vendor fork 月度 | 同左+五壳演进 | 自有+umi 上游 |
| Electron/Taro | 论证重开 | 论证重开 | 原论证保留 |

## 7. 选线建议【判断，最终由用户拍板】

- **③ 的真实代价被"语料最优"遮蔽了**：它在一票项上是三线中唯一没有成熟整件的；alita 插件 2026-04 在 V6 的 utoopack 构建链上**配置直接失效**（issue #11680 实锚）；自建 Activity 是可行路径但属工程自担（6 类已归档陷阱）。且芋道系统页全部自建 ≈ 把 001 的活重做一遍。
- **①② 的一票项都是开箱的**，区别在 UI 体系与工程形态：①最成熟（主力线、单仓、EP）；②给 AntD 视觉但吃 antdv 冻结/antdv-next 年轻的两难 + monorepo 复杂度。
- 若"多标签页必须开箱且要 AntD"→ ②（antdv-next 变体值得 PoC 优先）；若"最稳成熟"→ ①；若"React 语料+antd 官方线压倒一切且接受自建标签页+自建系统页"→ ③。
- **建议下一步：T-E 双线 PoC（①+②）先行**，③在一票项上的工程量已由本报告钉死（无成熟整件），若 PoC 中 ①/② 任一达标即无 ③ 必要性；PoC 需用户起后端（docker compose + server 48080）。

## 8. 待验项（PoC 清单，T-E）

1. 各线 install→dev→admin/admin123 登录（对接我方 DB 动态菜单）；
2. 设置面板：三布局/主题色/深色/水印（①注意其水印开关是否有实效——静态 grep 存疑）；
3. **多标签页 keep-alive：表单填一半→切页签→切回→状态保留**；
4. 租户下拉/切换；system 五页走查（对齐 001 验收面）；
5. CJK 路径专项（vben 官方 FAQ 有警告；vue3/pro 未验证）：D:\膳食营养分析系统\ 子目录跑 dev，红则测 subst 绕行。

## 9. Left undone / Decisions for you

**Left undone**：
- T-E PoC（需后端活实例——用户起 docker compose + server，或授权我起）；
- antdv-next 变体（②b）PoC 对比；
- ③线若坚持，Activity 自建原型 PoC。

**Decisions for you**：
- 选线拍板（等 PoC 后或现在直接定）；③线是否继续保留在候选（一票项证据链已不利于它）；
- PoC 时后端由谁起；antdv（冻结库）vs antdv-next（年轻库）若选②，取哪个变体。
