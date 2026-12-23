# Plan: 002-ui-design（整体 UI 设计）

<!-- last_reviewed: 2026-12-22（T002 实施回写：风险节 jsx-a11y 条目增补调研事实+回退改向[用户拍板维持原方案+常驻观察]；此前 12-21 三改：评审门通过 Status Draft→Approved——委托确认模式（001 tasks 同款先例）；轮 9 密度修正：方案 A3 重写为 antd 默认基线+Input/风险节更新） -->

**Status**: Approved（2026-12-21 用户委托 agent 基于事实审视后确认——两轮审视闭环：①plan 成稿+四拍板+spike 实测（PR #91，核记 PR-91.md）；②密度纪律修正后完整对抗式审视（PR #94/#95——残留 3 处修复+核记补录；FR 覆盖度 24/24 机械化核查、开放问题三闭合核对、验证链全绿）；用户终轮"检查没有问题就进行确认"委托即本翻转依据）
**Input**: specs/002-ui-design/spec.md（Approved 2026-12-21，24 FR）+ research.md §8 决议 1-34 + 本相位四项技术 spike 实测（compactAlgorithm 干跑/主色对比度计算/登录页三形态原型/七项依赖 registry 核查）+ 本相位新增拍板四项（2026-12-21 用户确认）：布局骨架=手搭+PageContainer / @google/design.md CLI 引入钉版 0.4.0 / 登录页=左右分屏 / 主色=默认色 #1677FF 先搭后调 / jsx-a11y=豁免+红绿验证。**2026-12-21 同日追加修正（用户）**：视觉基线回归 antd 默认尺寸体系——FR-004 重写（原高密度+不缩字号口径作废）、compact 字号缩减解禁（回退权登记 pending-rules），见 research.md §8 决议 43

## 技术约束

- **技术栈**：React 18.3.1 + TypeScript 5.9 + Vite 8.4.2 + antd 6.7.3 + @ant-design/pro-components 3.1.16-1（均 000/001 既有）。**新增 devDependencies 四件、全部精确钉版（无 `^`，ADR 002 版本链锁定纪律）**，npm 项均过宪法 MUST 人工审查（五字段见方案 F 审查表）：
  - `eslint-plugin-i18next@6.1.5`（2026-06-28 发布，过 pnpm minimumReleaseAge 冷却线）
  - `eslint-plugin-jsx-a11y@6.10.2`（2024-10-26 发布；**peer eslint ^3-^9 与本仓 ESLint 10.16.0 不满足**——pnpm peerDependencyRules 精准豁免+红绿验证夹具，见方案 D）
  - `@google/design.md@0.4.0`（2026-07-27 发布，过冷却线；0.5.0 发布 12-10 距今 11 天踩线不取）
  - `@ant-design/cli@6.7.2`（2026-11-23 发布，过冷却线；6.7.4 距今 7 天踩线不取；全局工具性质，devDependencies 钉版仅作版本锚，命令经 npx 调用）
- **架构**：纯前端（web/ 单端），零后端改动、零 API 契约变更（openapi.json 与 gen:api 管线不动）。布局骨架沿用 001 已验收的 main.tsx/menu.tsx（后端菜单白名单机制原样），仅做 PageContainer 包裹与 Sider collapsible 增强。
- **数据**：无新数据模型。localStorage 既有键沿用（theme/language/token/tenant），新增 `sider-collapsed` 一键（布局折叠持久化）。
- **合规**：WCAG 2.2 AA 交互基线（FR-020）；对比度目标 AA（FR-014）——**已知例外：主色 #1677FF 白字实测 4.10:1 不达 4.5:1（antd 官方 design.md 自认），用户 2026-12-21 拍板"先搭后调"：主色落默认值，FR-014/SC-008 条款原样保留，SC-008 走查时主按钮红项为已知缺口，调色属后续决策**。医疗合规视觉约定（水印/脱敏，FR-016）为前瞻约束本功能无验收面。

## 技术方案

参照成熟规范：antd 官方 design.md（DESIGN.md 底稿来源）+ Stitch DESIGN.md 格式规范（google-labs-code/design.md，格式正统）+ GitHub Primer 系统字体栈哲学（FR-017 已定）+ Ant Design Pro 页面容器范式（PageContainer）。

### A. 设计令牌体系（→ FR-001~007/011/012/014/017，SC-001）

1. **令牌定义模块**（`src/theme/tokens.ts`，FR-001 唯一来源）：
   - **Seed 级改动清单（最小集）**：`colorPrimary: '#1677FF'`（默认值显式落位——将来调色单点改此处；先搭后调拍板）、`fontFamily: system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif`（FR-017 中文栈）、`borderRadius: 6`（antd 默认值显式化，B 端克制取向）、`fontVariantNumeric: 'tabular-nums'` 经全局 CSS 落数值等宽（antd 无此 seed，走 `src/theme/global.css` 一条规则）
   - **Map/Alias/Component 层零覆写**（决议 14 纯 antd 原生路线）：语义色（success/warning/error）用 antd 默认派生；警示疲劳纪律（FR-006 橙黄档默认）属使用规则进 DESIGN.md 正文非 token 覆写
   - **组件级覆写仅一处**：`theme.components` 留空对象占位（恒传对象防 undefined↔object 重挂载坑——001 已知陷阱沿用）
2. **三态对接**（`app-root.tsx` 改造点）：ConfigProvider theme 传 `{ ...tokens.seed, algorithm }`——token 与 algorithm 正交叠加（antd 官方语义：token 覆写 + 算法换肤可组合）；既有 useTheme 三态 store 原样驱动 algorithm 切换。**改造行数预计 <10 行**（app-root.tsx:29-34 处）。
3. **尺寸基线=antd 默认（2026-12-21 用户修正）**：视觉基线采用 antd 默认尺寸体系（14px 字号/32px 控件/4px 网格，defaultAlgorithm）——**不启用 compactAlgorithm、不设全局 size 覆写**；spike ① 实测事实保留（compact 压字号 14→12/12→10/标题 38→32——research.md §8 决议 40）供未来启用时参考，但"字号被压即弃用"预锁已解除（用户明示可接受字号缩减，若未来启用 compact）。密度调整推迟到用户实际使用反馈后（回退权/启用权登记 memory/pending-rules.md）。
3a. **既有代码实态符合基线**（本轮核实）：五管理页 ProTable 未设 size（默认 middle/32px 行高）、顶栏三按钮 size="small"（功能紧凑合理保留）——**implement 相位无需为密度做任何改动**，维持现状即符合修正后 FR-004。
4. **零硬编码断言**（SC-001）：`checks/` 新增色值扫描脚本（复用 C 系列自研口径，扫 `web/src/**/*.{ts,tsx,css}` 的 hex 字面量，白名单=令牌定义文件+生成类型文件）；与 @google/design.md lint（对 DESIGN.md）分属两道检查。

### B. 布局规范（→ FR-008/009/015/024，SC-003）

5. **页面容器**（`src/layouts/main.tsx` Content 内包 PageContainer）：
   - 已装 pro-components 3.1.16-1 内含 PageContainer（v3 单体包确认，antd 6/React 18 兼容——迁移指南核实）；页头+面包屑+统一内边距开箱即用（Layout Token marginInlinePageContainerContent 等 v3 API）
   - **面包屑**：PageContainer `breadcrumb` 属性接 react-router `useMatches()` 自组装（route handle 携带标题 i18n key——路由定义处补 handle 元数据，一次性小活）
   - **既有五页包 PageContainer**：每页根级包一层（ProTable 已在页内，Card 包裹经 PageContainer 的 children 语义承载）；**FR-012 自动焕新靠 token 层**（页面代码不动色值），布局包裹属一次性结构改动非逐页手改色
6. **Sider 可折叠**（main.tsx:92-100 处）：`collapsible` + `collapsed` 受控 + localStorage 键 `sider-collapsed` 持久化（读取走 SSR 安全模式——localStorage 直接读，本仓 CSR 无水合问题）；折叠动画 ≤300ms（FR-018 布局过渡档）+ `prefers-reduced-motion` 尊重
7. **工作台占位**（FR-015）：首页路由从 not-implemented 换为 PageContainer 骨架页（标题"工作台"+空态说明"内容未来讨论"——决议 2 口径），侧栏保留系统管理单一模块不动
8. **自适应基线**（FR-024 桌面层）：900~2560px 内容区弹性（PageContainer 自适应+表格列固定）；五页 1280~1920 拉伸走查（SC-003 验收）
9. **被否方案（防重提）**：ProLayout 全家桶——重写 001 已验收布局（菜单树→menuDataRender 适配层+顶栏四件套→actionsRender/avatarProps 重映射），SC-004 验证面无谓变大；PageContainer 单点引入已覆盖 FR-008 全部需求。决策依据：改动面最小原则+手术式修改纪律（用户 2026-12-21 拍板）。

### C. 登录页重设计（→ FR-010，SC-004）

10. **形态：左右分屏**（用户 2026-12-21 选定，原型对比三形态后拍板）：
    - 左品牌区 42%（min-width 响应式下隐藏）：系统名+定位一句话+底部 slogan，深蓝底白字（**背景色不用 #1677FF 满饱和作大面**——用 token 派生的深一档 `colorPrimaryBg` 系或固定深蓝 #1E4680 级背景值走 DESIGN.md 语义角色，白字对比度 12+ :1 无虞）；禁用满饱和大面色（视觉纪律，与先搭后调不冲突——大面背景对比度过剩而非不足）
    - 右表单区：320-380px 垂直居中，租户下拉+账号+密码+提交按钮（001 全部表单逻辑与校验原样）
    - **行为零变更清单**（SC-004 红线）：租户 simple-list 拉取与 tenant-id 注入、token 存取与 401 跳转回携、防双提交锁、表单校验规则、错误呈现走 CommonResult 统一链路、autocomplete="username"/"current-password"（决议 18 避坑）、错误提示不泄露账号存在性
11. **双语文案**：登录页文案已有 i18n 键（001 locales login 组），补品牌区文案键（brand.name/brand.tagline/brand.slogan）

### D. i18n 三层防线（→ FR-013/021，SC-005）

12. **lint 拦截**（eslint.config 增配）：
    - `eslint-plugin-i18next@6.1.5` flat/recommended preset（`i18next.configs['flat/recommended']`），核心规则 `no-literal-string`：JSX 文本域检测（v6 默认仅 JSX markup——恰好匹配我们场景：页面内中文文案硬编码）
    - **渐进节奏**：存量五页+登录页 warning（不阻断——spec FR-013 已锁渐进模式）；**新增文件 error**（flat config 按 files/glob 分域：`pages/**` 旧文件 warning 档，其余 error 档）——翻转观察期：五页存量迁移完成后（独立小任务），warning 全转 error，观察期=迁移任务合并时即翻转，不设时限
    - 已知边界如实登记：no-literal-string 多行链式调用漏检（upstream issue #162 open regression）——本仓 JSX 静态文本场景影响小；cubesMessage 误报经 eslint-disable 注释带理由处理
13. **键同步校验**（既有机制沿用+强化）：en.ts 以 `typeof zh` 镜像（001 机制，类型层已强制键一致）；新增 CI 显式步骤——typecheck 已覆盖键一致性（镜像类型即编译期校验），lint+typecheck 双通道即 FR-013 第二层防线（不新增脚本，复用管线）
14. **jsx-a11y 引入**（FR-020 交互基线的 lint 层）：
    - `eslint-plugin-jsx-a11y@6.10.2` 钉版 + `pnpm-workspace.yaml`（或 package.json pnpm 字段）`peerDependencyRules.allowedVersions: { "eslint-plugin-jsx-a11y>eslint": "^10" }` 精准豁免（pnpm 官方机制，只静音该包 peer 警告不全局放松）
    - **红绿验证夹具**（implement 相位任务）：temp/ 写故意违规文件（`<img>` 无 alt + `<div onclick>` 无 role）→ eslint 跑该文件**必须报错**（至少 alt-text/interactive-supports-focus 两规则命中）→ 证据入 tasks 实录；不报错即回退：卸载+登记 pending-rules 挂"jsx-a11y 7.0 发布后重试"（决策 2026-12-21 用户拍板）
    - 规则档位：flatConfigs.recommended 全 error（react 生态标准档）
15. **namespace 粒度**（开放问题③闭合）：**按界面区域单 namespace**（现状 notImplemented/common/layout/login 四组已按此运行）——002 新增 brand/pageHeader/workbench 三组；**不按功能域拆文件**（001 单文件 zh.ts/en.ts 镜像类型机制成熟，拆文件引入 @types 复杂度，YAGNI——003 业务功能起量后再评估拆分）
16. **antd ConfigProvider locale 联动**：既有机制（app-root.tsx useLocale→locale prop）沿用，登录页双语文案即此通道
17. **被否方案（防重提）**：@i18next-plugin/eslint（功能更全但 2026-02 新出包龄 10 个月，事实标准仍是 eslint-plugin-i18next）；i18next-parser 自动抽取（存量迁移独立小任务时再评估）

### E. DESIGN.md 产出（→ FR-023，SC-008 工具化）

18. **仓库根 DESIGN.md**（本相位成稿，YAML frontmatter+九节+自检清单节）：
    - **YAML frontmatter**（机器可读 token，Stitch 规范字段）：colors（primary #1677FF + antd 语义色四件+中性色三层表面模型）/ typography（中文字体栈+tabular-nums 说明）/ rounded（antd 默认档位）/ spacing（4px 网格）/ components（button-primary 等核心组件引用 token）
    - **九节正文**（人读理由）：Overview（低饱和医疗蓝方向+antd 默认尺寸基线+纯蓝图表取向+先搭后调色彩策略如实记载——高密度表述已随 FR-004 修正移除）/ Colors（语义角色+使用规则：红只给过敏原拦截与危急值——FR-006 警示疲劳）/ Typography（系统栈+等宽数字）/ Layout（4px 网格+密度通道=antd 默认无覆写）/ Elevation（flat-first）/ Shapes / Components（ProTable+ModalForm 范式+PageContainer）/ Do's & Don'ts（禁硬编码色值/禁满饱和大面/红色纪律/动效纪律摘要）/ Responsive（900-2560 弹性+手机四硬规则前瞻）
    - **第 10 节：新页面自检清单**（决议 32 缺口④）：FR-019 四态/FR-020 交互基线/FR-021 文案/FR-022 图标收敛为开发者 checklist（勾选式，每页实施前自检）
    - **dark 主题**：YAML 只写 light 档（Stitch 规范单主题文件；dark 主题语义走 antd darkAlgorithm 派生，DESIGN.md 正文注明"dark 经算法派生，token 仅 light 基线"）
19. **验证挂接**（三层防线之"验证"层）：
    - `npx @google/design.md lint DESIGN.md` 进 checks 链（红项清零为过——lint 11 规则含 broken-ref/contrast-ratio WCAG 自动校验/missing-primary）
    - **contrast-ratio 规则与"先搭后调"的相互作用**：lint 的 contrast-ratio 校验的是 DESIGN.md 里 components 定义的 bg/text 对——button-primary 若写 `backgroundColor: {colors.primary}` + `textColor: '#FFFFFF'` 会 warn（4.10:1）。处置：**如实保留该 warn**（工具如实报告=已知缺口的机器化登记，与用户拍板一致），不篡改色值骗工具过——DESIGN.md 落"known issue"注记；将来调色时 warn 自动消除
    - CODEBUDDY.md §2 目录地图增 DESIGN.md 行 + §4 工作纪律索引补"UI 工作前先读 DESIGN.md"指针行（self_guard 保护范围外——正常编辑）
20. **底稿来源**：antd 官方 design.md（`npx @ant-design/cli design.md` 可离线输出或直接抓 ant.design/design.md）——改写要点：主色/字体栈/密度取向换本项目决议，组件节从 antd 原型组件改为 ProTable/PageContainer 范式，增自检清单节

### F. 依赖审查表（宪法 MUST 红线，七项）

| # | 依赖 | 形式 | registry 五字段核查（2026-12-21 实测） | 结论 |
|---|---|---|---|---|
| 1 | @google/design.md@0.4.0 | npm devDeps | Google Labs 维护（google-wombot/ofrobots/mrdoob）；Apache-2.0；Node≥18；repo google-labs-code/design.md（29.7k★）；0.4.0 发布 2026-07-27（0.5.0 距今 11 天踩冷却线不取）；周下载 44 万；依赖 zod/yaml/citty 等 9 项常规 | **引入**（用户已拍板） |
| 2 | eslint-plugin-i18next@6.1.5 | npm devDeps | edvardchen 维护；ISC；Node≥18.10；repo edvardchen/eslint-plugin-i18next；2026-06-28 发布过冷却线；周下载 182 万（事实标准）；单依赖 requireindex；**无 peerDependencies 声明**（registry 实测——ESLint 10 无 peer 冲突） | **引入** |
| 3 | eslint-plugin-jsx-a11y@6.10.2 | npm devDeps | ljharb（ESLint 生态核心维护者）；MIT；repo jsx-eslint/eslint-plugin-jsx-a11y（3.6k★）；2024-10-26 发布（包龄 2 年+，稳定）；**peer eslint ^3-^9 与本仓 10.16.0 不满足** → peerDependencyRules 精准豁免+红绿夹具（方案 D14） | **引入**（豁免+验证，用户已拍板） |
| 4 | @ant-design/cli@6.7.2 | npm devDeps（版本锚） | antd 官方五维护者（afc163/zombiej/chenshuai2144 等）；MIT；Node≥20；repo ant-design/ant-design-cli；6.7.2 发布 2026-11-23 过冷却线 | **引入**（工具链：antd lint/doctor/token 查询） |
| 5 | antd-skill×2（决策指南+CLI 工作流） | .codebuddy/skills/ 文件 | 非 npm——ant-design 官方 skill（决议 25 定案）；项目级 skills 目录进 Git 共享 | **引入**（决议 25 既有定案） |
| 6 | web-design-guidelines 固定快照 | 文件快照（本地 references/guidelines.md） | 非 npm——Vercel 官方 95.2 万安装 skill 的规则快照（决议 25 定案）；固定快照无运行时风险 | **引入**（决议 25 既有定案） |
| 7 | mattpocock/prototype + vercel-react-best-practices | skill | 非 npm——决议 25 定案（120 万/96.6 万安装）；prototype 本相位已用于登录页原型 | **引入**（决议 25 既有定案） |

**不引清单维持决议 26 原状**（taste-skill/impeccable/ui-ux-pro-max/jest-axe/axe-playwright/可变 URL 版/awesome-cursorrules/addyosnine 五+三类，理由见 research.md §8 决议 26）。

## 数据模型

无（纯前端视觉层；localStorage 新增 sider-collapsed 一键，无持久化 schema 变更）。

## 契约变更

无（零后端、零契约：openapi.json 不动，gen:api/check:api 管线原样绿即验）。

## 风险与权衡

- **主色先搭后调的已知缺口（用户 2026-12-21 知情拍板）**：#1677FF 白字 4.10:1 不达 AA 4.5:1（antd 官方 design.md 自认+官方建议 darken colorPrimary）。后果：SC-008 走查主按钮/链接对比度红项、DESIGN.md lint contrast-ratio warn 保留、FR-002"低饱和"取向暂不满足。缓解：token 单点落位（`tokens.ts` colorPrimary 一行改全局生效）+ 缺口三处如实登记（spec 不改+DESIGN.md known issue+plan 本条）——调色属后续独立小决策，切换成本一行。**被否：现在就改深一档**（用户拍板先用默认；A1 #275BA5/A2 #2361B8/A3 #206AC5 三候选已验证可过 AA 留档 research，将来调色直接取用）
- **jsx-a11y peer 豁免的上游风险**：eslint-plugin-jsx-a11y 未官方支持 ESLint 10，极端情况规则静默失效。缓解：红绿验证夹具（implement 相位任务化）+ pending-rules 登记豁免依赖（jsx-a11y 7.0 发布时移除豁免）。社区实证：eslint-plugin-github 官方仓库同款做法（issue #680）
  - **[T002 实录更新 2026-12-22]**：夹具红态实证 6.10.2 规则在 ESLint 10 下真实生效（8 errors 精确命中预期规则），静默失效风险已排除。**调研修正（plan 相位未纳入的事实）**：官方 ESLint 10 支持无 ETA（issue #1075 开 8 个月维护者明示无时间表，PR #1081 未合并；6.10.2 2024-10-26 后零发版）；社区 fork `eslint-plugin-jsx-a11y-x`（eslint-community 组织治理背书，e18e/module-replacements 官方替代推荐，规则 parity 有真实库 1390 文件逐条一致的硬实证[fork issue #110]）为 ESLint 10 生态新主选，但 0.2.1 发布于 2026-12-02（20 天包龄踩本仓冷却线）+ pre-1.0 experimental。**用户拍板（2026-12-22）**：维持 6.10.2+豁免+夹具主方案；回退/升级路径改向——原"7.0 发布时移除豁免"改为"fork 满月后（≈2027-01）走完整依赖审查评估切换"（常驻观察项登记 pending-rules，触发位：原版出 7.0/fork 出 1.0/与 #14 a11y 测试工具同批）
- **eslint-plugin-i18next 已知 regression**：no-literal-string 多行链式调用漏检（issue #162）。影响面：本仓 JSX 静态文本为主，链式调用文本罕见；如实登记不阻断
- **PageContainer 与既有页面的包裹改动**：五页根级包一层属结构改动（非"零逐页手改"字面——FR-012 的自动焕新指视觉 token 层零手改，结构包裹是 FR-008 布局规范的一次性实施，两者语义不同，收敛检查时按此口径验收）
- **design.md 格式 alpha 期漂移**：@google/design.md 0.4.0 钉版锁死；格式 stable 后升级评估挂 pending-rules
- **登录页深蓝品牌区背景色**：不走满饱和 #1677FF 大面（视觉纪律+对比度过剩无问题但气质失衡），用深一档背景（#1E4680 级）+白字——属 DESIGN.md 语义角色层决策非主色 token 覆写
- **视觉基线修正的回退权（用户 2026-12-21 拍板）**：FR-004 已重写为"antd 默认尺寸基线，不强制高密度"；原"高密度+密度经间距不缩字号"口径与 compact 弃用预锁作废。**回退条件**：用户实际测试后认为默认尺寸偏松/字号过大 → 一句话指令即恢复原纪律（FR-004 原文留档 research.md §8 决议 43）或启用 compactAlgorithm（实测数据在手：14→12/辅助 12→10/控件 32→28——启用即全套跟随，含字号缩减，用户已明示接受）。两个方向改动成本均一行级（tokens.ts 或 algorithm 配置）。
- **被否方案汇总（防重提）**：ProLayout 全家桶（方案 B9）；@i18next-plugin/eslint（太新）；namespace 按功能域拆文件（YAGNI，003 后再评估）；Style Dictionary/业务语义别名层（决议 14 已否）。（compactAlgorithm 移出被否清单——2026-12-21 用户解禁，未启用但不再是"否决"状态，属"待用户实测后决策"）
