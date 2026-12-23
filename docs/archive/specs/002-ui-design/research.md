# Research: 002 整体 UI 设计（specify 相位调研）

<!-- last_reviewed: 2026-12-21（轮 9 密度纪律修正：FR-004 重写回 antd 默认尺寸基线+字号缩减解禁+回退权，决议 43） -->

> 三路并行调研汇总（站内现状 / 信息架构 / 外部对标+antd 6 能力边界），2026-12-18。
> 本文档是 specify 相位讨论与 spec.md 成稿的事实底座；外部结论均带来源，站内结论带文件路径。
> 注：001 在 specify 相位仅落 spec.md；002 按用户"充分调研"要求增设本文档（sdd-workflow §2 允许 research.md，提前至 specify 相位属本功能扩展）。

## 1. 站内现状底数（设计令牌落位基础）

### 1.1 主题体系现状

- **定制深度：算法级且仅明暗**。`web/src/app-root.tsx:27-34` ConfigProvider theme 只传 `algorithm`（dark/default），无 token、无 components 覆写——**几乎白纸**，002 token 定制不会与既有覆写冲突。
- **三态主题 store 已就绪**（`web/src/theme/index.ts`）：preference/resolved 双层（'light'|'dark'|'system'→resolved），matchMedia 监听，localStorage"无存储=跟随系统"语义，模块加载先于首帧。
- **现成钩子**：`html[data-theme]` + `document.styleScheme` 副作用（`theme/index.ts:40-44`）——自定义 CSS variables 的分叉点；`theme.useToken()` 已有三处消费先例（app-root/main/role 页），token 落位后自动跟随。

### 1.2 布局与信息架构现状

- 主布局（`web/src/layouts/main.tsx`）：全宽 Header（昵称/语言/主题/登出四件套）+ 200px 固定 Sider（不可折叠）+ 裸 Content（**无页边距容器、无面包屑、无 PageHeader、无多标签页**）。
- 菜单（`web/src/layouts/menu.tsx`）：后端 menus 树 + RENDER_WHITELIST 白名单剪枝（5 叶子），ICON_MAP 静态映射 7 个图标；注释已预留"002+ 菜单大增时再评估 Iconify 本地集"。
- 当前菜单树：系统管理(/system) → 用户/角色/部门/租户列表/租户套餐。
- 首页路由落 not-implemented 占位（`web/src/router/index.tsx:37`）——工作台首页尚无归属。

### 1.3 页面范式与缺口

- **已定型范式**：ProTable + ModalForm + actionRef.reload 三件套（user/role/tenant 三页同构）；权限按钮用 `usePermission().has()`；行级确认 `App.useApp().modal.confirm`。
- **缺口（002 需从零建）**：品牌色/字体/间距/密度所有 token 未定义；**无任何全局 CSS 文件**（无 reset/无 CSS variables）；**字体链路完全不存在**（全 src 无 font-family 声明）；无图表库（echarts/antv/@ant-design/charts 均未安装）；登录页为最小功能形态。
- **文案边界现状**：i18n 框架层就绪（i18next + zh/en 镜像类型约束），但管理页业务文案全部页面内硬编码中文（`web/src/locales/zh.ts` 仅约 25 键）——002 需决策文案归属。

### 1.4 依赖清单（web/package.json 实测）

antd ^6.7.3 / @ant-design/pro-components 3.1.16-1（已含）/ @ant-design/icons 6.3.4 / react 18.3.1 / react-router 7.18.7 / swr 2.5.1 / dayjs / i18next 27.2.12 / vite ^8.4.2。**图表库：无**。

## 2. 信息架构分析

### 2.1 角色主线（docs/prd.md §3/§4）

7 类角色中**营养师是唯一横跨全专业流程的角色**——「以患者为中心的任务流」vs「以模块为中心的功能分区」是导航设计核心矛盾。医院角色（医师/护士）围绕筛查-诊断-执行；食堂管理员主线=带量食谱+群体分析；平台运营围绕租户生命周期。

### 2.2 页面类型地图（PRD 功能点推导）

| 类型 | 估计量 | 典型形态 | FR 依据（代表） |
|---|---|---|---|
| 列表管理型 | 18~22 个 | 表格+筛选+弹窗/抽屉 CRUD（001 已定型） | FR-01-01/06/07、FR-04-06/16/17、FR-06-01/03/04、FR-07-01/02、FR-15-05 |
| 高密度录入型 | 8~11 个 | 分步向导/行内计算表格/搭建器 | FR-02-01/02/03、FR-04-04/05/12、FR-09-01/04、FR-01-01/10/14、FR-05-08/12 |
| 可视化报告型 | 6~8 页/10+ 种图表 | 对比条形+环形+堆叠+雷达+折线+分层塔图 | FR-05-01~05/13、FR-03-03/04/05、FR-01-01 全景 |
| 工作台/看板型 | 1~3 个收敛为工作台首页 | 任务卡片流（状态色/倒计时/处理人） | FR-09-02/03、FR-05-07/11、FR-01-09 |
| 机构看板型 | 3 个 | 统计卡片+分布图+趋势 | FR-07-05/08、FR-03-06 |

**配餐编辑器是全系统交互密度之最**（FR-04-12 实时超限/短缺提示）——形态选择（全屏工作区 vs 页面内嵌）影响二级导航深度。

### 2.3 三端硬约束（信息架构视角）

1. **Web=基准**；桌面=Web 同构+**全局同步状态指示**（在线/离线/冲突待裁决→顶栏级「同步中心」入口+桌面独有冲突裁决页）。
2. **手机响应式全功能、复杂交互不降级**（FR-08-04）：顶级导航组 5~7 个内；功能路径 ≤3 级；高密度录入须有分步化/抽屉化/底部操作栏触控形态；禁 hover/右键依赖。
3. **小程序=扫码只读报告**：报告须有**独立路由**（不经主导航树）、信息架构自包含（竖屏滚动无全局导航）。
4. 报告页固定信息构件：成分表版本+DRIs 版本+计算口径标注（FR-05-01 可复现性验收级 NFR）。

### 2.4 导航结构候选（3 案）

**候选 A：按业务流程分组**（工作台→档案→调查→评估→诊断→配餐→随访→报告→基础数据→机构→平台）
- 优点：与专业主线一字不差，营养师心智零翻译成本。
- 缺点：顶级组 10+ **违反手机 5~7 组约束**；食堂主线跨三组路径割裂；医院专属语义过重。
- 适用：仅医院单机构深度部署最优。

**候选 B：按能力域分组**（客户档案/膳食调查/营养评估/…/平台运营）
- 优点：与 FR 编号/权限映射最直；组内扩展不动组间。
- 缺点：**用户按任务思考而非按模块**——一个患者服务跨 6 组往返；组数 10 超标；跨域连续操作（FR-04-12）被分界打断。
- 适用：技术上干净但用户视角最弱。

**候选 C：双层「工作台+中心」结构**（推荐起点）
- 第一层：角色工作台（任务卡片流+全局患者搜索）；第二层 6 个中心：客户中心 / 评估中心（医院展开非医院收起）/ 方案中心 / 随访与报告 / 基础数据 / 机构与平台（按 RBAC 显隐）。
- 优点：6 组满足手机约束；工作台承接全部"推送-处理"型 FR；"中心"=角色裁剪单元（食堂 5 组、健身 3 中心即覆盖）；档案全景作患者上下文锚点弥合跨域跳转；与 001 兼容（system 组降级为机构与平台子层）。
- 缺点：工作台是全新页面类型；"中心"粒度需精确拿捏；评估中心对医院（筛查→诊断顺序敏感）与咨询（无筛查）需组内二级导航差异化。

## 3. antd 6 Design Token 能力边界（版本口径：项目 antd ^6.7.3 / 官方 6.7.4）

### 3.1 Token 体系（来源：ant-design.antgroup.com/docs/react/customize-theme-cn）

- 四层：Seed（colorPrimary/borderRadius 等最小变量，算法派生梯度）→ Map（派生梯度）→ Alias（批量控制）→ Component（组件级 `theme.components.*`，≥5.8.0 起支持派生计算）。v6 完成全量组件 DOM 语义化（classNames/styles 按语义插槽定制）。
- 算法三套可组合：default / dark / compact（`algorithm: [darkAlgorithm, compactAlgorithm]` 合法）。

### 3.2 本项目四项定制能力（均确认可用）

| 项 | 方式 | 备注 |
|---|---|---|
| 品牌色 | `theme.token.colorPrimary`（Seed 级） | 算法自动派生 hover/active/背景色板 |
| 圆角 | `theme.token.borderRadius`（Seed 级） | 派生各尺寸 |
| 密度 | 组件 size 三档 + compactAlgorithm 双通道 | 建议：报告/表格密集页 compact 或 size=small，表单 middle |
| 字体族 | `theme.token.fontFamily` | 中文场景需自带字体栈（antd 默认偏英文） |

### 3.3 CSS Variables 模式边界（对 spec 有直接影响）

- v6 默认纯 CSS Variables 模式（样式切换轻量、多主题复用）。**但**变量默认挂 hash 类名作用域，作用域外元素拿不到；"全局裸消费 var(--ant-*)"是踩坑高发区（issue #56345/#57325）。
- **约定建议**：自定义样式消费主题一律走 `theme.useToken()`，避免直接引 `var(--ant-*)`——与 001 FR-010"禁硬编码颜色"一脉相承。

### 3.4 图表生态（结论级）

官方推荐 @ant-design/charts 2.x（基于 G2/G6/L7）；营养报告场景只需 `@ant-design/plots` 子集（统计图表）可显著控包体。图表配色从 `theme.useToken()` 取 token 注入与 antd 6 通道打通。**新依赖引入须走人工审查红线（safety.md §2）——plan 相位执行。**

## 4. 外部对标（设计语言层）

| 产品 | 可借鉴结论 | 来源 |
|---|---|---|
| Philips Tasy EMR（iF 奖） | 12 列网格+workflow-based navigation；"让高风险 EMR 更快读、更难错"而非好看 | ifdesign.com/en/winner-ranking/project/tasy/230118 |
| Philips Filament | 设计语言四层方法论（UX modules/patterns/UI components/**design tokens**）——与本项目 token 策略同构 | dls.philips.com/filament |
| 卫宁 WiNEX | 国内医疗 B 端蓝系高密度严谨气质代表；自研组件库 16 组主题配色+动态换肤 | winning.com.cn（WiNEX 2025） |
| Nutritics | panel/workspace 架构、light/dark 双主题、tile/list 双视图 | nutritics.com |
| Nutrium | 语义三色（黄跳过/绿按计划/蓝记录）**始终带文字标签**——色觉无障碍正面案例 | help.nutrium.com |
| Ant Design Pro v6 | React19+antd6+CSS 变量主题——Dashboard/表单/列表模板可直接对标 | pro.ant.design |
| TDesign | "桌面+移动+小程序统一风格"多端一致模式——与本项目三端架构直接对标 | tdesign.tencent.com |
| 本机 awesome-design-md | 54 个 DESIGN.md（ibm.md 临床蓝底稿/notion.md 暖极简/stripe.md 高端 SaaS/sentry.md+posthog.md 暗色数据密集） | C:\Users\秦梓尧\.codebuddy\skills\品牌设计风格专家\references\ |

## 5. 候选设计方向（3 案）

### 方向一：临床蓝·专业严谨风（推荐基线）

- 主色深临床蓝（IBM Blue 60 `#0f62fe` 或 antd 默认 `#1677ff` 深一档 `#0a5bd3`）；标准四语义色；**高密度（compact/size=small）+小圆角 4-6px（Stripe 式克制）**；中文无衬线+数字 tabular-nums，标签/数据可 Mono 点缀（IBM Plex 双轨参照）。
- 参照：Philips Tasy、卫宁、本机 ibm.md、Ant Design Pro。
- 适配：四类机构全覆盖（医疗蓝=行业默认预期）；报告黑白打印不依赖色彩。
- 风险：**医疗蓝同质化**（与 HIS 全行业撞脸，品牌记忆度弱）——可用"蓝+营养绿辅助色"（数据可视化主色）缓解。

### 方向二：营养绿·清爽健康风

- 主色营养绿（`#00b96b` 或深一档 `#00874a`）+暖白背景（`#faf9f7`）；中密度+中圆角 6-8px（Nutrium/Airtable 友好感）；圆润无衬线，字号略大（C 端报告可读性）。
- 参照：Nutrium、Nutritics light、本机 notion.md。
- 适配：咨询/健身**最佳**（健康联想强，小程序亲和力高）；医院可接受但弱于蓝。
- 风险：**严谨诊断场景观感偏轻**（GLIM/临床报告欠权威）；品牌绿与语义绿冲突（需拉开色相或偏 teal）。

### 方向三：深色·数据密集风（不建议默认，可做可选主题）

- 深灰蓝底+高亮主色；darkAlgorithm+compactAlgorithm 组合；Mono 数字（Sentry/PostHog 气质，本机参照）。
- 适配：监控/仪表盘页可用；**医生长时间使用无先例、报告打印完全不适配**。
- 结论：仅作 Web 端可选主题（antd darkAlgorithm 切换成本低——001 已有暗色基建），不做默认。

**调研倾向**：方向一为默认+吸收方向二品牌辅助色（营养绿用于数据可视化与 C 端报告）+方向三留可选主题——最终由用户拍板。

## 6. 医疗合规设计要素（FR-15-06/15-04/05-09 设计层）

1. **水印**：antd Watermark 组件直接可用（v6 防篡改增强：overflow hidden + onRemove 回调）；约定建议——内容=操作者工号+姓名+时间戳，斜向平铺，对比度 ≤0.15 alpha；患者详情页/报告预览页强制，列表页按机构配置。
2. **列表脱敏**：服务端完成再下发（前端只渲染脱敏后数据）；姓名保姓氏去名字（`张*`，姓氏是检索主键——与"保留末字"二选一）；手机号前 3 后 4；界面掩码与导出件规则一致。
3. **红绿灯色觉无障碍**（WCAG 1.4.1 颜色不能是唯一通道）：状态必须带文字标签或图标冗余（Nutrium 正面案例）；红绿对可改蓝橙对或拉开明度差；图表用 Okabe-Ito 色板；分档 badge 可"色+形"双编码。

## 7. 关键决策点清单（供讨论轮与 spec 成稿）

1. **导航结构**：候选 A/B/C 拍板（倾向 C 基线）。
2. **工作台是否进 P0**：承载的 FR（09-03/05-07）为 P1，但信息架构不为它预留顶级位置则后期插入成本高。
3. **设计方向**：方向一/二/三或组合拍板（倾向"一为基线+二为辅助色+三为可选主题"）。
4. **密度取向**：高密度（临床风）vs 中密度（亲和风）——影响 compactAlgorithm 与组件 size 全局选择。
5. **品牌绿/蓝之外的品牌辅助色策略**：数据可视化配色独立于品牌色（Okabe-Ito 或 token 派生）。
6. **文案边界**：管理页业务文案是否纳入 i18n（现状硬编码中文）——影响 002 范围。
7. **页面级布局规范**：Card 包裹+统一页边距容器（001 空白项）+面包屑/可折叠侧栏是否纳入 002。
8. **图表库选型**：@ant-design/plots 子集 vs 全量 vs 其他——属 plan 相位（新依赖人工审查红线），spec 只写报告页需要什么图表形态。

## 来源清单（外部）

antd 官方（customize-theme / 6.0 公告 #55805 / changelog 6.7.4 / Watermark 文档 / cssVar issue #56345 #57325 / ant-design-charts README 与 2.3.0 发布）；Nutritics 帮助文档；Nutrium 帮助文档；Philips Tasy（iF Design + 案例页）；Philips Filament；卫宁 WiNEX 2025 与 WinDesign；TDesign/Arco/Semi 综述；医疗小程序脱敏/水印方案（bjdodo）；抖音公立医疗机构小程序脱敏规范；脱敏分级实践；WCAG 1.4.1 与 NCEAS 色盲安全色板；本机 awesome-design-md 案例库。完整 URL 见调研过程记录，spec 成稿引用时逐条标注。

---

## 8. 讨论轮决议记录（用户拍板，2026-12-18）

> 本节为 specify 相位与用户多轮讨论的结论登记（"说在对话里≠记在仓库里"）；后续轮次决议继续增补。

### 轮 1：信息架构与导航（2026-12-18 用户拍板）

1. **导航结构**：本轮**不建立完整导航栏模块树**——002 侧栏先保留现有"系统管理"单一模块（001 已建 5 页原样保留），业务模块树的建立推迟到业务功能开发时具体讨论（用户原话："先进行界面的设计，目前不是有系统设置这一个模块吗？先放这一个模块"）。
2. **工作台定位**：登录后首页=工作台，任务去导航栏找对应模块解决——首页展示内容未来具体讨论（即"预留位置"档：002 定骨架，内容后议）。
3. **【医】筛查/GLIM 归属**：属业务功能，开发业务时讨论放置位置（与决议 1 同口径）。
4. **多语言系统**：用户确认要建多语言系统，硬编码文字要消除（"全部 key 化"含义与成熟规范方案在轮 2 展开，见 §9）。
5. **§2.4 导航候选 A/B/C 与 6 中心模块树**：调研倾向 C 基线——但按决议 1，该树**不进 002 spec**，仅在 research.md 留档供业务功能开发时参考。

### 轮 2：多语言与规则建立（2026-12-21）

6. **i18n 规则方案**：三层防线全采纳——①lint 拦截（eslint-plugin-i18next `no-literal-string`，渐进式 warning→error 翻转）②键同步校验（CI 显式步骤，zh/en 镜像类型已有）③存量迁移（旧 5 页独立小任务，i18next-cli instrument 辅助+人工逐条复核）。规则成文进 002 spec（WHAT）；工具链引入与翻转节奏属 plan 相位（新依赖走宪法 MUST 人工审查红线）。
7. **语言范围**：中文+英文双语（zh 主语言，en 同步维护，01 镜像类型基建沿用）。
8. **已知边界**（spec 成文标注）：后端错误消息硬编码中文（芋道零国际化机制），前端切英文后接口报错仍中文——后端消息国际化不在 002 范围。

### 轮 3：视觉方向（2026-12-21 定案）

> 本轮前完成了六路补充深搜（医疗色彩研究 / NIST EHR 可用性规范 / GitHub 医疗组件生态 / B 端数据密集设计 / 色彩心理学 / 国内医疗 SaaS 对标——完整证据链含六轮搜索 30 条来源，关键结论已并入 §5 修正与 §6 扩充）。

9. **视觉方向定案（方向一：临床蓝·专业严谨）**：
   - 品牌主色与全体系用**纯蓝**（用户拍板）——营养绿不作品牌色也不作数据可视化辅助色，图表配色从蓝系梯度派生；同质化风险（与国内竞品同为蓝系）用户知情接受。
   - 主色取向**低饱和医疗蓝**（色相 215° 左右中低饱和——IACON 2024 证据：低饱和→信任/专业/competence，高饱和→攻击感；具体色值 plan 相位 token 化落位，spec 定取向）。
   - **警示疲劳规则采纳**（"红色只留给真正危及生命的值"——临床警示脱敏防护）：营养素超限/短缺提示默认橙黄档；红色仅保留过敏原强制拦截（FR-04-10）与危急值场景。
   - **深色主题保留为用户可切换可选主题**（跟随系统/浅/深三态，001 暗色基建沿用；默认浅色）。
   - 密度：高密度（方向一内含）——B 端证据：>30 分钟会话=分析型工作→密度优先（改间距不改字号/对比度）。
   - 状态指示三重编码（色+形+文字）与主界面 ≤5 色、红绿不单独承载语义：证据充分，直接成文进 spec（无需讨论项）。
   - 对比度目标：患者端（小程序报告）WCAG AAA 7:1，专业端 AA 4.5:1。
   - 六路证据关键条目：蓝=信任多项研究（Alberts 2011 / JMTP 2019 / IACON 2024）；NIST 正迁移原则（新系统长得像已知系统→绩效最优、错误更少——antd 成熟生态形态的最强论据）；NutriAgent-AI DESIGN.md 同领域实践（slate 深字+临床蓝+等宽数字+医疗备忘录式报告）；diets.org.cn 医院营养科 UX 要点（按角色分区+按流程组织+避免红绿组合）。

### 轮 4：页面布局与范围收口（2026-12-21 定案）

10. **布局规范全套采纳**：统一页面容器（页边距+面包屑+页头）+侧栏可折叠（Sider collapsible）+Card/ProCard 统一包裹——对齐 antd Pro 成熟范式（001 的空白项收口）。
11. **登录页重设计**：按方向一重设计（品牌区+低饱和医疗蓝视觉+双语文案）；功能行为（认证/租户选择/401 处理）沿用 001 语义不动。
12. **002 实施范围收口**：设计令牌体系（色彩/密度/字体/圆角）+ 布局规范落地 + 登录页重设计 + i18n 三层防线（规则成文）+ 既有五页与首页随 token 自适应焕新。**不进 002**：图表库引入、新业务页面、导航模块树建立、旧五页文案存量迁移实施（独立小任务）、后端消息国际化。

> **四轮讨论全部收敛（2026-12-21）**——信息架构（保留系统管理单模块+工作台预留）/ i18n（三层防线+中英双语）/ 视觉（纯蓝低饱和医疗蓝+警示纪律+深色可选）/ 布局（全套+登录页重设计+范围收口）。spec.md 成稿。

### 轮 5：前端设计深搜补充（2026-12-21，spec 成稿后用户追加讨论）

> 本轮六路搜索：中文字体方案 / design token 架构 / 登录页模式 / GitHub 设计系统（前四路）+ 动效规范 / 四态设计（后两路，含 metis motion-design.md 完整规范 WebFetch 核实）。

13. **中文字体策略（进 spec FR-017）**：**系统字体栈**（antd `token.fontFamily` 一条声明：`system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC"`）——零网络成本零维护，GitHub Primer 同款哲学（"GitHub 的声音就是操作系统的声音"）；关键实测：完整中文字体 2.14MB、Google 极限子集化后仍 32.4KB（比 Roboto 全量重 50%）——B 端管理后台场景品牌 webfont 投入产出不成立；数字用 tabular-nums 等宽（方向一已含）。
14. **令牌策略（进档备查）**：**纯 antd 原生**——002 只改 antd Seed 种子值（主色/圆角/字体栈/密度）+必要的组件级覆写，组件直接消费 antd token（001 已有三处先例）；四段式命名规范（类别-角色-变体-状态，两条红线：名字不编码原始值/语义层不按组件命名）进本节备档供自定义样式用；业务语义层（antd 之上的 CSS 变量别名层）与 Style Dictionary 多端管线**不做**——当前仅 Web 一端，超前投资（跨端需求出现再评估，属 plan 相位开放问题域）。
15. **动效纪律（进 spec FR-018）**：**完整按成熟方案成文**——核心检验句"每个动效必须回答什么状态变了、用户为什么需要看见；答案是'看起来酷'就删掉"；频率定档（日频 100+ 次操作零动画/modal·drawer·toast 标准档/一次性体验才允许庆祝）；时长四档（即时反馈 50-100ms/微交互 100-200ms/状态切换 200-300ms/布局过渡 300-500ms，UI 上限 300ms）；缓动五曲线（standard `cubic-bezier(0.2,0,0,1)` 等，禁 linear/bounce/elastic）；GPU 红线（只动 transform/opacity，禁 animating margin/height）；`prefers-reduced-motion` 强制尊重（WCAG 2.3.3）；反模式清单（`transition: all`/全同时长/页面加载入场动画/无限转圈/视差）。决策树收入本节供 plan 相位用。
16. **四态齐备纪律（进 spec FR-019）**：新页面四态齐备——首次空态（教学+主操作按钮）≠筛选空态（"清除筛选"按钮，共用"暂无数据"是最差写法）；错误态"发生了什么+怎么办"+重试+**保留用户已填内容**；加载态骨架屏（形态已知时）+<100ms 不显示+10-15s 超时转错误；状态转换时序（加载→内容 150ms 淡入/错误同容器替换/空态 300ms 最小时滞防闪现）。ProTable 自带兜底（001 五页现状）但纪律未成文——002 成文约束后续 30+ 页面；ProSkeleton 已在已装 pro-components 内，实施成本近零。
17. **布局实现层发现（备档，不改 spec WHAT）**：已装 `@ant-design/pro-components` 全家桶含 **ProLayout（菜单+面包屑开箱即用）/ PageContainer（页头+面包屑+统一容器）/ ProSkeleton**——FR-008 的"统一页面容器+面包屑"在 plan 相位可评估用 PageContainer 实现（零手写成本路径，001 布局层是手搭 antd Layout）。
18. **登录页形态细节（用户拍板后议）**：左右分屏范式（左品牌区 38-45%+右表单 320-380px 垂直居中）与三避坑（移动端隐藏品牌栏/autocomplete 属性/错误提示不泄露账号存在性）进本节备档——**登录页具体形态 plan 相位再议**（FR-010 的 WHAT 表述不受影响）。
19. **意外发现**：antd 官方已发布 `design.md`（ant.design/design.md，AI 可读的 antd 视觉语言规范文件）——plan 相位 token 落位可直接消费的官方底稿。

> **五轮讨论全部收敛（2026-12-21）**——轮 5 补齐字体/令牌/动效/四态四块规范空白。spec.md 增补 FR-017~019，仍待用户评审门确认。

### 轮 6：成熟设计规范全景+外部 skill 选型（2026-12-21 定案）

> 本轮 14 路搜索+2 次规范抓取：大厂设计系统全景（Material 3/Fluent 2/Carbon/HIG/Primer/Polaris）+政府级规范（GOV.UK/USWDS）+国内规范（TDesign/Arco/Semi/WeUI）+WCAG 2.2 +DESIGN.md 生态 +skill 安装量排行核实（skills.sh 2026-12 实数）+成熟做法三路验证（审查流程/a11y 金字塔/设计系统所有权）。

20. **成熟规范全景结论**：语义角色是所有大厂系统的共同脊柱（GitHub Crosswalk 对照表证实——antd 的 colorPrimary/colorBgLayout 即该脊柱的 antd 方言，纯 antd 路线与全行业结构一致）；GOV.UK 错误三件套（页顶汇总可跳转+字段级红边框+动词开头文案+永不清空表单）为表单密集场景教科书；WCAG 2.2 AA 新增基线（目标 ≥24×24px/焦点不被遮挡/拖拽须有替代）；国内 TDesign"多端统一"与 WeUI 零包体为切片 3 参照。spec 增补 FR-020（WCAG 基线）并升级 FR-019（错误三件套精度）。
21. **DESIGN.md 三层防线机制（进 spec FR-023）**：产出时机=设计决策从取向变事实的 plan 相位；防遗忘三层=文件（仓库根 DESIGN.md，Stitch 九节结构）+指针（CODEBUDDY.md/rules 留"UI 工作前先读"行——DESIGN.md 不像 CODEBUDDY.md 自动注入，无指针即死文件）+验证（硬编码色值扫描进 checks——"文件指示+CI 验证视为一体"，agent 遵循是概率性的）。外部参照三件：antd 官方 design.md（底稿）/填空模板反模式节（骨架）/awesome-design-md（结构参考）。业界定位："2026 年最新的设计系统原语"（SOTA 评述）。
22. **UI 文案规范（进 spec FR-021，Microsoft 官方 writing style）**：错误消息绝不指责用户；按钮=动词短句主动语态；帮助文本一句答"这有什么用"；术语全站一致（同一概念永远同一措辞）——与四态/i18n 直接协同。
23. **图标库纪律（进 spec FR-022）**：开源库优先（"2026 从零画 300 个图标几乎总是白费力气"——@ant-design/icons 已在用覆盖 95%）；24 网格+2px 安全边距+统一描边 1.5~2px+keyline 视觉平衡+线/充两态（非活跃线框/活跃填充）+kebab-case 命名。
24. **响应式断点规范（挂 pending-rules 待办）**：不现在成文（002 桌面 ≥1280px 基准+断点细节随 FR-08-04 逐页适配实施时定）——挂待办区防遗忘，触发条件"首个手机响应式页面实施前"。
25. **外部 skill 六项引入定案（全部 plan 相位安装，四槽位不打架）**：
    - **antd-skill**（ant-design 官方：ant-design 决策指南+antd CLI 工作流两 skill）——组件库槽位；项目级 .codebuddy/skills/ 进 Git 共享；覆盖 antd6+Pro5+ProComponents+React18-19 与项目栈完全匹配
    - **@ant-design/cli**（官方 CLI：antd lint 查废弃 API/doctor/token 离线查询）——确定性验证层；npm 新包走宪法 MUST 人工审查红线
    - **web-design-guidelines 固定快照版**（Vercel 官方，95.2 万安装）——审查槽位；本地 references/guidelines.md 快照（18 规则类 500+ 条）无运行时风险；与 DESIGN.md 互补（重叠条款以 spec 为准）
    - **eslint-plugin-jsx-a11y**——a11y 金字塔底座（写时拦截 alt/ARIA/键盘违规，抓约 20%）；npm 红线审查后装
    - **mattpocock/prototype**（120 万安装，总榜第 2）——丢弃型原型对比（登录页方案/主色候选页用）；作者可信（TS 社区头号教育者）
    - **vercel-react-best-practices**（96.6 万安装，总榜第 3）——React 性能/代码质量层；Next.js 味规则跳过
    - 保持已装：anthropics/frontend-design（130 万安装总榜第 1，方向手艺层——美学主权在 DESIGN.md，skill 只做执行手艺）、agent-browser（001 走查已装，浏览器验证槽位）
26. **五项不引（连同理由留档）**：taste-skill/impeccable/ui-ux-pro-max（方向 skill 同类互斥+与 DESIGN.md 美学主权冲突+重型依赖 Node22+Chrome/CLI 二进制/Python）；jest-axe/axe-core playwright（a11y 金字塔上层，web 测试基建不存在——挂 pending-rules 触发"测试体系建立时"）；web-design-guidelines 可变 URL 版（运行时拉取规则漂移+供应链面）；awesome-cursorrules（无 antd 专项+社区质量参差+维护放缓 90 天零发布）；addyosmani/web-quality-skills（与已拍板 jsx-a11y 层次重叠、量级低）。
27. **成熟做法三层分工（备档）**：审查=自动化首查+人工判断混合（Google 60% 矛盾反馈研究/Monday.com 首次反馈时间降 30-40% 实证；与项目 checks 体系同构）；a11y=测试金字塔从底建（自动化覆盖仅 30-40% WCAG——GDS 142 障碍实验/Deque 数据；人工键盘+读屏带环绕所有层=001 走查即此带）；生成=美学主权内部化（tecnostack"决策层必须团队拥有"/OpenAI 品牌 token 双喂 Figma 与模型实践/"lint 做发现比模型便宜可靠"）。四槽位最小集（uibrik 横评：同类两 skill 会打架）：方向+审查+组件库+浏览器验证——我们选型恰好填满四槽各一个（frontend-design+web-design-guidelines+antd-skill+agent-browser）。
28. **安装量排行的诚实边界（备档）**：安装量度量触达面不度量质量（热门捆绑包替其他 skill 收安装量；仅统计 npx 通道不含手动拷贝）——选型以"官方来源+栈匹配+四槽分工"为准，排行仅作地图（skills.sh 2026-12 实数：frontend-design 130 万/prototype 120 万/vercel-react-best-practices 96.6 万/web-design-guidelines 95.2 万）。

> **六轮讨论全部收敛（2026-12-21）**——轮 6 定案成熟规范增补（FR-020~023+FR-019 升级）与外部资源引入清单（六引五不引四槽位）。spec.md 增补至 23 FR，待用户评审门确认。

29. **自适应布局决议（进 spec FR-024，2026-12-21 用户三连拍板）**：**分层落位**——①桌面弹性层（002 内有验收面）：适配边界 900~2560px（B 端四步法边界值）、响应式仅作用于内容区（侧栏/顶栏不参与宽度响应只做折叠切换——企业微信"三段式"实例同款）、栅格对齐 antd 24 列+Gutter 三档 8/12/16（具体值 plan 相位 DESIGN.md 定）、**断点体系用 antd 原生断点**（xs<576/sm≥576/md≥768/lg≥992/xl≥1200/xxl≥1600/xxxl≥1920，不自造断点表）、表格关键列固定+次要列横滚、五页 1280~1920 拉伸走查验收；②手机前瞻约束层（002 内无验收面，FR-016 同模式）：四硬规则（不横滚/不缩字 14-16px 保底/触控 ≥44px/复杂交互降形态不降功能——PRD FR-08-04 口径）、导航 Drawer 真隐藏（**antd Sider breakpoint 折叠仅收窄 80px 图标栏不足以隐藏——GitHub 实战核实**）、表格转卡片（独立阅读型）或关键列固定横滚（比较型）、双栏表单转单栏。成熟做法证据链：B 端局部选择性响应式（行业共识：C 端全适配成本 B 端不可承受）+四步参数配置法（蓝蓝设计）；antd 官方适配方案（画板 1440/左右布局左固定右缩放——001 正此结构）；手机适配决策框架三问与组件降档模式表（PixelCake/codenow）；容器查询组件级响应式 2026 可用（95%+ 浏览器零 polyfill，分工纪律：容器查询管组件内部/媒体查询管页面骨架——003+ 业务组件备档）；验收工具链备档（375×812+1280×800 双档截图+scrollWidth 溢出检测，**innerWidth 假阴性坑**——Gist 实战）。

> **六轮+追加讨论全部收敛（2026-12-21）**——自适应布局 FR-024 落盘，spec 增至 24 FR。待用户评审门确认。

### 轮 7：成熟规范完备性对照（2026-12-21，spec 评审门审视轮）

> 本轮为评审门审视的一部分：用户要求"网络调研成熟规范，对照检查 spec 是否满足/缺失"。三路外部调研（业界设计系统六层模型与生产就绪 checklist / antd 6 主题实践常见坑 / WCAG 2.2 B 端常漏条款）+ 主线程对仓库实态的逐项核验（useToken 9 处先例实测/全域零硬编码 hex 实测/Sider 布局实态/001 归档 spec 机制引用核对）。

30. **完备性对照结论**：spec 覆盖度约 90-95% 满足业界成熟口径（对照基线：Foundations/Tokens/Components/Patterns/Layouts/QA 六层模型 + 生产就绪 checklist 四部分 + WCAG 2.2）。已覆盖：令牌/布局/响应式/QA 验收/动效/四态/文案/图标/DESIGN.md 工件均有落点；显式裁剪非缺漏：Components 层走纯 antd 原生、Patterns 层留业务功能生长、W3C Design Tokens Format Module 2025.10 跨工具交换格式不做（单端无需求，与决议 14 一致）。审视未发现失实或 P1 级问题，建议过门。
31. **缺口① compactAlgorithm 字号陷阱（进 spec Edge Case）**：外部源码推导实测（CSDN antd 紧凑模式文章）称 compactAlgorithm 除压高度/间距外还降字号基线 14→12px——与 FR-004"密度经间距实现而非缩小字号"直接冲突。处置：FR-004 优先通道钉死为组件 size=small+间距 token；plan 相位若拟采用 compactAlgorithm 须先 `theme.getDesignToken()` 干跑核验字号，字号被压即弃用。
32. **缺口②③ WCAG 1.4.4 与 2.4.2（进 spec FR-020 与 SC-002）**：1.4.4 文字 200% 缩放可用性（AA 级、B 端最常漏条款——低视力年长医疗用户真实存在）与 2.4.2 每页 document.title 随路由更新（A 级）。走查口径 SC-002 追加 200% 缩放抽检一次。缺口④ 新页面自检清单（OpenClaw DESIGN_SYSTEM"新页面 Checklist"模式——把 FR-019/020/021/022 收敛为 DESIGN.md 内开发者单页自检表）留 plan 相位 DESIGN.md 产出时增一节实施，不进 spec。
33. **两见闻（无需动作，备档）**：① antd Modal.confirm 等静态方法不消费主题 context 的坑——001 已用 `App.useApp().modal.confirm`（app-root `<AntApp>` 包裹）走正确通道，无遗留；② designlang DESIGN.md spec v0.2 已出（八节+YAML front matter+badge 生态）——本项目锁 Stitch 九节结构与其兼容，无需改。
34. **评审门通过**：用户 2026-12-21 批准——采纳三处增补（Edge Case 补 compact 陷阱/FR-020 补 1.4.4+2.4.2/SC-002 补缩放抽检）后过门，spec Status Draft→Approved，进入 plan 相位。

> **七轮讨论全部收敛（2026-12-21）**——评审门通过（完备性对照三增补批准），spec 24 FR 定稿 Approved，下一步 plan 相位。

### 轮 8：plan 相位四拍板+spike 实测（2026-12-21）

> 本轮 plan 相位执行中：三 spike 实测（compactAlgorithm 干跑/主色候选对比度/登录页三形态原型）+ 七项依赖 registry 核查 + 网络四路补研（DESIGN.md 官方格式规范/antd 官方 design.md 内容/i18n 插件生态/ProComponents v3 兼容）。产出 plan.md 与仓库根 DESIGN.md。

35. **布局骨架拍板（用户）**：**手搭+PageContainer**——保留 001 已验收 main.tsx/menu.tsx（后端菜单白名单机制原样），Content 内包 PageContainer（已装 pro-components 3.1.16-1 内含，antd 6/React 18 兼容实测核实）+ Sider collapsible+持久化；面包屑接 react-router useMatches 自组装。被否 ProLayout 全家桶（重写已验收布局+适配层+SC-004 验证面变大）。
36. **@google/design.md CLI 拍板（用户）**：引入钉版 **0.4.0**（0.5.0 发布 11 天前踩 pnpm 冷却线不取）——lint 进 checks 验证链（11 规则含 WCAG 对比度自动校验/断引用）。Google Labs 开源 DESIGN.md 格式规范的工具链（29.7k★ Apache-2.0，维护者 google-wombot/ofrobots/mrdoob）。
37. **主色拍板（用户两轮）**：**先搭后调——token 落位 antd 默认 #1677FF**，FR-014/SC-008 原样保留（对比度红项为知情接受缺口，三处如实登记）；已验证达标候选留档：A1 #275BA5（6.72:1）/A2 #2361B8（6.05:1）/A3 #206AC5（5.34:1）——对比度计算脚本实测（antd 默认 4.10:1、IBM #0F62FE 5.00:1 同批测算）。中间轮用户问"为什么默认的不行/AA 的作用"——结论：antd 官方 design.md 自认默认色不达 AA 且官方建议 darken；AA 是低视力用户可读性底线（spec FR-014 已定），默认色饱和度也不符 FR-002 低饱和拍板；用户知情后仍选默认（先搭体系）。
38. **登录页形态拍板（用户）**：**形态一左右分屏**（三形态原型对比后选定，原型页 temp/login-forms-prototype.html 丢弃型）；左品牌区 42% 深蓝底（brand-deep #1E4680 级背景非满饱和 primary）+右表单 320-380px 垂直居中；认证行为零变更清单落 plan 方案 C10。
39. **jsx-a11y 处置拍板（用户）**：**豁免+红绿验证**——pnpm peerDependencyRules.allowedVersions 精准豁免该包 ESLint peer（6.10.2 peer ^3-^9 vs 本仓 10.16.0），implement 相位写违规夹具（img 无 alt 等）验证规则真报错，不报错即回退挂待办等 7.0。社区成熟做法实证：eslint-plugin-github 官方仓库同款（issue #680）；pnpm 官方文档 peerDependencyRules 机制。
40. **compactAlgorithm 弃用（spike ① 实测）**：antd 6.7.3 getDesignToken 干跑——compact 全线压字号（fontSize 14→12、fontSizeSM 12→10、Heading 38→32 等），与 FR-004 直接冲突，弃用；密度走组件 size+间距 token（spec Edge Case 预锁路径兑现）。
41. **依赖 registry 实测**：eslint-plugin-i18next 6.1.5 **无 peerDependencies 声明**（registry 实测，ESLint 10 无冲突）；@ant-design/cli 钉 6.7.2（6.7.4 距今 7 天踩冷却线）；@google/design.md 0.4.0 过线。七项审查表落 plan 方案 F。
42. **DESIGN.md 产出**：仓库根落盘（YAML frontmatter token+九节正文+第 10 节新页面自检清单）；@google/design.md lint 实测 0 error/3 warn（1=主色先搭后调已知缺口如实保留+2=语义色徽章白字，YAML 注释落设计意图——实际渲染走 antd 浅底深字派生档）。Windows 注意：pnpm dlx spawn design.md 报 os error 193（bin 入口非 Win32 可执行），绕道=temp 本地安装+node 直调 dist/index.js。

### 轮 9：密度纪律修正（2026-12-21 plan 成稿后用户追加拍板）

> 背景链：轮 7 决议 31 预锁"字号被压即弃用"→轮 8 决议 40 spike 实测确认压字号→弃用落档。用户复询"什么时候实测的/实测的是什么"（澄清：实测对象是 compactAlgorithm 对字号数值的影响，与语言切换无关——getDesignToken 纯函数干跑）；随后两轮拍板：先"恢复默认+允许字号缩减+改纪律+留回退权"，再收敛为"使用 antd 默认的字号间距等"——最终口径如下。

43. **视觉基线回归 antd 默认尺寸体系（用户拍板）**：**FR-004 重写**——antd 默认尺寸基线（14px 字号/32px 控件/4px 网格，defaultAlgorithm），不强制高密度、不启用 compact、不设字号下限；"密度经间距实现而非缩小字号"禁令作废（字号缩减解禁——若未来启用 compact，辅助档 10px 可接受）；**对比度不降低保留为唯一底线**。**回退权**：用户实际测试后认为不妥（默认偏松/字号过大），一句话即恢复原纪律或启用 compact——两向改动成本均一行级（tokens.ts/algorithm 配置）。**原 FR-004 措辞留档**："（高密度取向）系统应采用高密度呈现（密集表格 size=small、紧凑间距），密度调整经间距实现而非缩小字号或降低对比度（B 端证据：research.md §5 方向一与 B 路裁决）"——恢复时以本档为底。**影响面**：①代码零改动（五页 ProTable 本就默认 middle——本轮 grep 复核）；②决策 9 的"密度：高密度"子项与决策 40 的"弃用"后续均被本决议取代（实测事实保留供启用参考）；③已建 main.tsx 顶栏三按钮 size="small" 维持（功能紧凑合理，非密度纪律产物）。

### 轮 10：T002 实施前外部调研（2026-12-22 implement 相位）

> 用户要求"完整通过网络与 GitHub 搜索调研，参考成熟规范的做法"后再实施 T002。两轮调研（四路检索+npm registry 实查+GitHub issue 核实+定向深查），核心结论已回写 plan 风险节与 pending-rules。

44. **jsx-a11y 生态实态（两轮核实）**：①官方 ESLint 10 支持**无 ETA**——issue #1075 开 8 个月（2026-02 ESLint 10 发布后即开），维护者 ljharb 明示无时间表（"有更新会贴"），支持 PR #1081 未合并；6.10.2 为 2024-10-26 发布，两年零发版；ESLint 9 已 2026-08-06 EOL，降级无门。②社区 fork **eslint-plugin-jsx-a11y-x**（2026-05 从 es-tooling 转 eslint-community 组织治理——ESLint 官方公告的社区治理组织，宗旨"高依赖 ESLint 包存活永不失维护"；e18e/module-replacements 收录为官方替代推荐；sanity-io eslint-config-studio v7/dr1m11 log-stream-viewer ADR 等生产采用）；规则 parity 硬实证：真实 Next.js 库 1390 文件双插件对比 341 条 findings 在 ESLint 9/10 下逐条一致（fork issue #110）；但 0.2.1 发布 2026-12-02（20 天包龄踩本仓冷却线）+pre-1.0+自标 experimental。③维护沉默的公正解读（dev.to 维护信号分析）：jsx-a11y 编码 WAI-ARIA 规范，规范稳定包即稳定，"零发布"可能是"做完了"——但 ESLint 10 peer 缺口是真实未完成工作。
45. **成熟规范全景——两派并存互为回退**：①**原版派**：React 官方文档（reactjs.org/web.dev）推荐双通道（jsx-a11y 静态 lint+react-axe/axe-core 运行时，与 002 三层防线[jest-axe 组件层+axe-playwright E2E 层挂 pending-rules #14]完全同构——lint 层非单点押注）；Grafana core 生产实践（eslint.config.js 全 .tsx 启 jsx-a11y recommended+配套 axe E2E+Storybook a11y，渐进策略原文"一次修不完→规则先 warn→PR 列清单→清完转 error"）；rslint（字节 web-infra）2026-05 镜像 jsx-a11y@6.x recommended 做 preset（6.x 规则集仍是全生态 parity 参照基准）。②**fork 派**：eslint-community 治理背书+sanity-io/ADR 案例，dr1m11 ADR 明写反向回退"fork 失速→回原版+peer override"——与本项目已批准方案恰互为镜像。③渐进迁移业界两派：--max-warnings 递减门槛 vs flat config files 分域 warning 档；本仓存量整页硬编码中文量大，files 分域更干净（ESLint 官方文档确认级联"后声明胜出"=官方 file-pattern override 形态）。
46. **jsx-a11y 选型拍板（用户，2026-12-22）**：**维持原方案（6.10.2+peer 豁免+红绿夹具）+常驻观察**。理由：夹具把唯一实质风险（规则静默失效）变成当场可验证项；换 fork 收益是卫生级非功能级（peer 警告已精准豁免静音）；冷却线红线不豁免。**回退改向**：原"死等 7.0"（事实基础已被调研推翻）改为"夹具失败→登记 pending-rules 挂 fork 满月后（≈2027-01）走完整依赖审查引入"；**常驻观察项**（登记 pending-rules）：fork 过冷却线后评估切换，触发位=原版出 7.0/PR #1081 合并、fork 出 1.0 或发版轨迹明朗、与 #14 a11y 测试工具同批评估。**夹具红态已实证生效**（8 errors 精确命中预期规则），回退预案不需启动。
47. **eslint-plugin-i18next ESLint 10 兼容实证（补强 plan F 表结论）**：第三方实测文章确认 6.1.5 在 ESLint 10.15+Node 22 下正常工作（与 registry 无 peerDependencies 实测一致）；v6 默认 markup-only 模式下 prop 字符串（title=/placeholder= 等）不在检测面——T002 实施中 error-boundary 仅"回首页"JSX 文本子节点被拦截、title prop 中文未被报，此行为边界实证确认。

### 轮 11：T003 实施前令牌路线调研（2026-12-22 implement 相位）

> 用户要求"充分通过网络与 GitHub 搜索调研，参考成熟规范的做法，讨论是否需要直接引入成熟规范"后再实施 T003。三路深调研（antd 官方文档+社区最佳实践+真实项目仓库），核心结论回写 tokens.ts 注释与 tasks.md 实录。

48. **令牌技术路线调研全景——antd 原生即 antd 项目的"成熟规范"（用户拍板维持）**：①antd 官方 customize-theme 文档：ConfigProvider theme+Seed/Map/Alias 三层令牌+algorithm 派生引擎是 antd 自带令牌体系（与 DTCG 原始/语义/组件三层同构，派生由 antd algorithm 而非构建管线完成）；ant-design-cli 官方 design-v6.md 权威口径明示 seed 最小集"usually colorPrimary, status colors, borderRadius, **fontFamily**, fontSize"。②真实项目实践（三仓库佐证）：Colony 模板（src/config/theme/index.ts 双轨 antd token+框架 CSS 变量，预设色板经 seed 派生）、croupier 博客（Umi+antd6 antdThemeConfig.ts 单一真相源，对比度偏离带 WCAG 依据注释纪律）、Skyroc Admin（ThemeSetting 集中派生一切）——**全部"单文件 token 源+ConfigProvider"形态，无一家引入通用管线**。③W3C DTCG v2025.10（2025-10-28 首稳定版，24+ 组织背书）+Style Dictionary v4=跨平台多端+Figma/Tokens Studio 设计工具交换格式——本项目当前单端 Web、无设计师协作，两大价值场景均不存在；行业警示"团队规模小或产品早期，过度设计 Token 系统反而拖慢迭代"。④@google/design.md export 命令支持导出 DTCG JSON/Tailwind——**DESIGN.md→DTCG→Style Dictionary 是切片 3 三端落地时现成逃生通道，现在零成本保留选择权**。
49. **T003 调研拍板（用户，2026-12-22）**：**维持 plan 已批准的 antd 原生令牌路线，不引入 DTCG/Style Dictionary 管线**（与 plan 决议 14 纯 antd 原生路线一致）；调研三增量惯例全部吸收——①tokens.ts 注释落 WCAG 依据纪律（将来对 antd 默认值的刻意偏离须附对比度实测注释，croupier 同款）；②深色主色由 darkAlgorithm 自动派生勿手动分叉 colorPrimaryDark（Colony 手动分叉属 antd 外做法，走查已实证 #1668dc 派生正确）；③本决议防未来重提（DTCG 引入议题以本档+DESIGN.md export 逃生通道为准，切片 3 触发时重评）。
50. **antd 6 theme 嵌套 API 教训（T003 实施发现，P1 级）**：plan/tasks 字面 `{ ...tokens.seed, algorithm }`（seed 展开在 theme 顶层）在 antd 6 下**静默失效**——antd 真实 API 要求 seed 嵌在 `theme.token` 子对象（config-provider/index.js:410 `{ ...defaultSeedToken, ...token }` 合并逻辑实证；config-provider/hooks/useTheme.js:40-43 token 深合并）。首走查暴露机制：colorPrimary/borderRadius 与 antd 默认值相同的断言"通过"是**假阳性**（不构成验证），fontFamily 是唯一与默认不同的 seed 天然成为探针暴露 bug。修正 `theme={{ token: themeSeed, components, algorithm }}` 后全部断言真命中。**通用原则（入 pitfalls 候选）**：断言值与默认值相同的项不算验证通过——验证 token 注入须用与默认不同的探针值。
