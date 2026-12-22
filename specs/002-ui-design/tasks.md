# Tasks: 002-ui-design（整体 UI 设计）

<!-- last_reviewed: 2026-12-22（第七次同日：三组截图回签销项+T006c PR #112/#113 号回填）；此前第六次同日**T006c 白边根治**（body margin reset——1 行修复+误诊链登记）；此前第五次同日**T006b 延伸小任务实录**（框架配色全浅色+56px+标签栏调研决策登记）；此前第四次同日 T006 勾选+完成实录——PageContainer+面包屑+工作台占位+五页包裹+13 处操作列 Button type=link a11y 修复[三规则回 error 基线]+租户列表 scroll.x 横滚收口；此前同日 PR #105 号回填+T003 截图抽查回签销项；再前 T004+T005 勾选与实录、T003 勾选与两条尾注[antd 6 theme.token 嵌套 API 偏差教训+探针原则]、T002 勾选+渐进块目录域口径注记[六目录内新增文件同 warning 档——plan D12 目录域语义]） -->

**Status**: Approved（2026-12-21 tasks 相位过评审门——起草后经独立证伪复审[agent-fdfd0dc2]揪出 P1×2+P2×8 全项修复（commit 7cb9263，核记 review-records/PR-98.md）+ 用户严格审视要求闭环 + 用户确认；11 任务 Phase 结构进 implement——每任务新会话）

**Input**: specs/002-ui-design/spec.md（Approved，24 FR/8 SC）+ plan.md（Approved，方案 A-F/四拍板/七项依赖审查表）+ research.md §8 决议 1-43。

**任务→用户故事映射**（spec 四故事）：P1 令牌体系 = Phase 3（T003-T005）；P2 页面布局 = Phase 4（T006-T008）；P3 登录页重设计 = Phase 5（T009）；P4 i18n 防线 = Phase 2（T002 工具链就位——spec 口径"002 内=规则成文+工具链就位"，存量迁移是后续独立小任务）。

**实施策略**：Incremental（单人增量式——spec-kit 三策略选型=团队规模匹配，001 同款先例）。

## 任务清单

<!-- 格式（spec-kit 纪律+001 先例）：- [ ] [TaskID] [P?] [Story?] 描述带文件路径 → verify: [命令]；依赖 blocked by 标注 -->

### Phase 1: Setup（共享基建——无 Story 标签）

- [x] T001 四 devDeps 精确钉版安装（plan F 依赖审查表 1-4 项 npm）：`web/package.json` 新增 eslint-plugin-i18next@6.1.5 / eslint-plugin-jsx-a11y@6.10.2 / @google/design.md@0.4.0 / @ant-design/cli@6.7.2（全部无 `^` 精确钉版，ADR 002 版本链锁定纪律）+ `web/pnpm-workspace.yaml` 增 peerDependencyRules.allowedVersions 精准豁免（"eslint-plugin-jsx-a11y>eslint": "^10"——pnpm 官方机制只静音该包 peer 警告）→ verify: `cd web && COREPACK_NPM_REGISTRY=https://registry.npmmirror.com corepack pnpm install && corepack pnpm typecheck && corepack pnpm lint && corepack pnpm build` 四命令全 exit 0；`grep -cE '"eslint-plugin-i18next": "6\.1\.5"|"eslint-plugin-jsx-a11y": "6\.10\.2"' web/package.json` 输出 2（钉版形态——键值分离两行各 1）；install 输出无 peer 警告（豁免生效）
  <!-- **完成实录（2026-12-22，PR #99）**：四命令全绿（install 4 包齐装+typecheck+lint+build）+grep 断言 2+无 jsx-a11y peer 警告；pnpm-workspace.yaml 经 prettier 格式化（键值单引号形态）后 lint 复绿；pnpm 12.29 输出"peerDependencyRules 于 pnpm 13 弃用"提醒（use "overrides" with ":peer"）——本仓 packageManager 钉 12.29.0 不受影响，T002 依赖该豁免；四包 registry 反抢注核验通过（Google 官方/ant-design OIDC/edvardchen/evcohen）；本会话执行系用户明示豁免"每任务新会话"仅此一次 -->
  <!-- 失败回退预案（plan 风险节）：jsx-a11y 装包或豁免异常即卸载+登记 pending-rules 挂"jsx-a11y 7.0 发布后重试"（用户 2026-12-21 拍板）——T002 夹具才是"规则真实生效"的判定点 -->
  <!-- plan F 表 5-7 项（antd-skill×2/web-design-guidelines 快照/mattpocock+vercel skills）去向交代：**用户级 skill，随用随取不入库**（implement 相位按需 session 调用——plan 相位已用 prototype 完成登录页原型即此模式）；非仓库工件，无任务承载属有意决策（2026-12-21 复审 P2-2 拍板） -->

### Phase 2: Foundational（Story 4 防线工具链——阻塞所有后续代码任务）

- [x] T002 [US4] eslint 双插件配置与红绿夹具（plan D12-D14，FR-013/020 lint 层）：`web/eslint.config.js` 增配——①eslint-plugin-i18next flat/recommended（no-literal-string 核心规则；渐进档：**按既有页面目录精确列举** user/role/dept/tenant/tenant-package/login 六目录 warning 不阻断，`src/pages/` 下其余（含新增）文件一律 error 档——flat config 按 files 分域，防新页面逃过防线[plan D12"旧文件"限定语义]）②eslint-plugin-jsx-a11y flatConfigs.recommended 全 error ③**红绿夹具**（`web/src/pages/__fixture__.tsx` 临时文件故意违规：`<img>` 无 alt + `<div onclick>` 无 role/无 tabIndex + 硬编码中文 JSX 文本 → `cd web && corepack pnpm eslint src/pages/__fixture__.tsx` 必须报错[预期命中 alt-text/click-events-have-key-events 或 no-static-element-interactions 任一键盘类规则/no-literal-string——夹具含 role="button" 无 tabIndex 用例兜底稳定触发 interactive-supports-focus] → 证据入本行注记 → 删夹具复跑 `corepack pnpm lint` 复绿；cubesMessage 误报经 eslint-disable 注释带理由处理）→ verify: 夹具红态实录（eslint 输出含上述规则名）+ 删除后 `corepack pnpm lint` exit 0（六目录存量 warning 不阻断）；四命令全绿
  <!-- **完成实录（2026-12-22，PR #102）**：红态夹具 8 errors 精确命中——alt-text(10:7)/click-events-have-key-events(11:7,18:7)/no-static-element-interactions(11:7)/interactive-supports-focus(18:7 兜底用例稳定命中)/no-literal-string×3(15:8,23:8,26:13)——**jsx-a11y 6.10.2 在 ESLint 10 下规则真实生效，peer 豁免无静默失效**，回退预案（fork jsx-a11y-x）不需启动；绿态=删夹具后 0 errors+64 warnings（全为渐进档存量）+prettier 全过；四命令全绿（install 幂等 68ms/typecheck 0 错/lint 0 error/build 2.14s 成功——chunk>500kB 为既有基线非新增）。**实施发现三项（超出 plan 预判）**：①存量 Table 操作列 `<a onClick>` 范式触发 jsx-a11y error 39 处（13 位置×3 规则：anchor-is-valid/click-events-have-key-events/no-static-element-interactions；antd 文档示例同型的真实键盘可达性缺陷）——六目录渐进块三条规则同降 warn（Grafana 同款"存量先 warn 修复后转 error"先例），修复挂 T006 布局层同批（本就动五文件），修毕转 error；②`router/error-boundary.tsx` "回首页"为 i18next error 档首次拦截的存量漏文案——当场 t() 化修复（common.backToHome zh/en 镜像新增，FR-013 防线闭环实证：新增代码零硬编码通过 lint 拦截落地）；③cubesMessage 误报未出现（v6 默认 markup-only 模式下 prop 字符串不在检测面，无需 disable 注释）。T002 前置调研（2026-12-22 会话，用户要求"成熟规范怎么做"）：jsx-a11y 官方 ESLint 10 支持无 ETA（issue #1075，6.10.2 两年零发版）+ 社区 fork eslint-plugin-jsx-a11y-x（eslint-community 治理背书+parity 硬实证但 20 天包龄踩冷却线）→ 用户拍板"维持原方案+常驻观察"（fork 满月后评估切换，登记 pending-rules 常驻观察项）；React 官方双通道（lint+axe 运行时）与 002 三层防线同构佐证 lint 层非单点。本会话执行系用户明示豁免"每任务新会话"（同 T001 模式，连续第二次，仅此会话） -->
  <!-- 000 T11 遗留知识沿用：ESLint 10 与 jsx-a11y peer 豁免的规则静默失效风险——夹具是唯一证据，失败即回退（预案见 T001 注记）；no-literal-string 多行链式漏检属 upstream 已知 regression（issue #162），如实登记不阻断 -->
  <!-- 复审注记（PR #102 证伪复审 P2-2）：渐进块为**目录域**降档——六目录**内部新增**文件（如 T009 在 login/ 下拆新组件）同落 warning 档，error 防线在此窗口不对旧目录内新文件阻断（plan D12 目录域语义忠实实现）；T005/T006/T009 实施时知悉此口径，任务级 verify 以人工走查+typecheck 兜底 -->
  <!-- blocked by: T001 -->

### Phase 3: User Story 1 令牌体系（P1）
**Goal**: 统一视觉语言（主色/语义色/密度/字体/圆角单一定义源）。**Independent Test**（spec 原文）：令牌落位后 001 五个管理页与登录页**零逐页手改**即呈现新视觉，浅/深两主题下走查全部可读。

- [x] T003 [P] [US1] 设计令牌模块落位（plan A1-A3，FR-001/002/004/017）：`web/src/theme/tokens.ts` 新建——seed 三项（colorPrimary '#1677FF' 显式落位[先搭后调拍板，将来调色单点改此处]/fontFamily 中文字体栈[system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif]/borderRadius 6 显式化）+ `theme.components` 空对象占位（恒传对象防 undefined↔object 重挂载坑——001 已知陷阱沿用）+ `web/src/theme/global.css` 新建（tabular-nums 等宽数字全局规则——antd 无此 seed）+ `web/src/app-root.tsx` ConfigProvider theme 合入 `{ ...tokens.seed, algorithm }`（改造 <10 行，token 与 algorithm 正交叠加——antd 官方语义）+ main.tsx 入口导入 global.css → verify: 四命令全绿 + dev 走查 DOM 断言（`--ant-color-primary: #1677ff` 生效 + `font-family` 含 PingFang SC + 五页视觉统一——走查通道优先 agent-browser，60s 止损降级 playwright-cli[001 T11 先例]）
  <!-- **完成实录（2026-12-22，PR #104）**：四命令全绿（install 幂等 198ms/typecheck 0 错[首跑 seed satisfies ThemeConfig 报 TS2353，修为 satisfies NonNullable<ThemeConfig['token']>——seed 是 token 子对象非 ThemeConfig 顶层]/lint 0 error+prettier 全过[app-root 格式一处 format 修复]/build 3.50s 成功——chunk>500kB 既有基线）；run_all 双引擎绿（agentsmd-lint 100 分 + doc_consistency 0 warning）。**走查通道降级**：agent-browser open 60s 止损（daemon 故障，001 同病史第七次）→ playwright-cli 通道全程完成。**DOM 断言真命中**：--ant-color-primary #1677ff（浅）/#1668dc（深=darkAlgorithm 派生，token 与算法正交叠加实证）+ --ant-font-family 含 PingFang SC/Microsoft YaHei/Noto Sans CJK SC（.ant-input computed 同步消费）+ tabular-nums body 生效；深色无残白残黑（layout rgb(0,0,0)/table rgb(20,20,20) 全深色链）；六页×浅/深 12 截图落 temp/t003-screens/（视觉通道本会话不可用，DOM 断言兜底+截图留用户抽查——001 T11 先例）。**截图抽查回签（2026-12-22）**：用户已抽查完毕（密度与主色未提出异议——密度回退权/调色决策均不触发）并授权删除；删除实际执行于同日后续会话。**登记更正**：PR #106 原文误写"截图已清理删除"——当时 Glob 工具因 .gitignore 的 `temp/*` 规则看不见截图（`.gitkeep` 反豁免可见制造"目录已空"假象），据此误判"文件已不存在"而未执行删除指令；用户质询后 Bash ls 取证坐实 12 张 PNG 一直在盘（从未有人删过），随即补删。完整教训见 memory/pitfalls.md 2026-12-22 条。temp/ 现恢复仅 .gitkeep——T003 验收遗留环节闭合。**实施发现（P1 级，已修）**：plan/tasks 字面 `{ ...tokens.seed, algorithm }` 展开在 theme 顶层——antd 6 真实 API 要求 seed 嵌在 theme.token 子对象下，顶层展开静默失效（首走查 --ant-font-family 仍是 antd 默认英文栈暴露此 bug；colorPrimary/borderRadius 首查"通过"系假阳性——antd 默认值恰与显式值相同，fontFamily 值不同才暴露）。修正为 `theme={{ token: themeSeed, components: themeComponents, algorithm }}`，复验全部断言真命中。**plan 字面与 antd 6 API 偏差如实登记**（复审核记+research.md 决议双承载）。**观察项（如实登记不扩码）**：body 裸文本 computed font-family=Times New Roman（浏览器默认）——fontFamily seed 只覆盖 antd 组件，本仓页面文本均在 antd 组件内无实际影响；若未来出现裸文本页面，是否补 body font-family 一行留用户裁决。**本会话执行系用户明示豁免"每任务新会话"（连续第三次，仅此会话）**；后端 jar 重建（2026-12-22 11:46 含 PR #100 修复）+48080 UP 32s+dev server 起动如常。**调研结论（2026-12-22 用户要求网络调研后拍板）**：维持 antd 原生令牌路线不引入 DTCG/Style Dictionary 管线（单端无交换场景；antd 官方 customize-theme 即 antd 项目成熟规范；@google/design.md export 支持 DTCG JSON 留作切片 3 三端逃生通道）——决议落 research.md §8；tokens.ts 注释吸收两项惯例（WCAG 依据注释纪律/深色主色由 algorithm 派生勿手动分叉） -->
  <!-- blocked by: T002（新增文件即受 lint 防线管辖——i18next error 档对新代码生效，本任务文案须 t() 化过关）——实际无文案新增（tokens.ts/global.css 零用户可见字符串），i18next 天然通过 -->
  <!-- 首次实现有 bug 的教训（agent 视角）：plan 字面 `{ ...tokens.seed, algorithm }` 是 antd 5 时代社区惯写法，antd 6 必须嵌 token 子对象；同类坑的通用检测法=断言值与默认值相同的项不算验证通过（fontFamily 是唯一与默认不同的 seed，天然是探针） -->
- [x] T004 [US1] DESIGN.md 验证挂接（plan E19，FR-023 三层防线之"验证"层）：`checks/run_all.js` 增一条 exec——`npx @google/design.md lint DESIGN.md`（web/ cwd 下跑，0 error；3 warn = 1 条主按钮 #1677FF 白字 4.10:1 已知缺口 + 2 条语义色徽章白字[DESIGN.md YAML 已注释落设计意图：实际渲染走 antd 浅底深字档]——**全部如实保留不篡改**，与用户"先搭后调"拍板一致）+ `CODEBUDDY.md` §2 目录地图增 DESIGN.md 行 + §4 工作纪律索引补"UI 工作前先读 DESIGN.md"指针行 → verify: `node checks/run_all.js` exit 0（新条目含且通过）；`node checks/render_facts.js --write` 后再跑 run_all 仍绿（README 事实镜像同步）
  <!-- **完成实录（2026-12-22，PR #105）**：调研先行（用户要求全面网络调研后实施）——`designmd` 别名/dist 直调为官方 Windows 解法（`.md` bin 名与文件关联冲突，官方 README+PR #104 文档化）；lint 退出码语义天然匹配任务口径（errors>0→exit 1，仅 warnings→exit 0），**本地实测 dist 直调 EXIT=0（0 error/3 warn/1 info，3 warn 与已知缺口记载逐条一致）**；生态 CI 先例（stitchprompt/CSDN 教程）用 npx -p 锁版 designmd——本仓已钉 0.4.0，直调 dist 等价且避 npx Windows .cmd shell 问题。**实施与任务字面的偏差（调研后修正）**：①exec 通道=**node 直调 web/node_modules/@google/design.md/dist/index.js**（非任务字面 npx——即任务注记的回退预案通道，本地实测优先选它；runEngine 只对 npx 开 shell，node 直调天然跨平台）；②§2 目录地图 DESIGN.md 行**已在 plan 相位 PR #91 落位**（本轮只核对不重复增行），实际新增=§4 4.2b 指针行；③挂接形态=run_all 独立引擎 3 段（非 C 系列——不破坏 doc_consistency 零依赖纪律，不触发 C12 同步义务）；④CI 降级：dist 缺失（CI checks job 不装 web 依赖）→ warn 跳过不失败（引擎 1 同款：工具缺失≠漂移），本地全量生效；--hook/--gate 模式跳过（Stop/门禁语义均为文档漂移，免非文档检查）。**红绿两态实录**：绿态 run_all exit 0 含 `[engine:design-md-lint]` 段；红态临时破坏 token 引用（{colors.surface}→{colors.nonexistent}）→ broken-ref 3 errors → run_all exit 1 → 复原复绿。**文档同步四文件**：CODEBUDDY（§2 checks 行+§3 三注释[run_all 三段链/scan_hex_colors 新行/CI 引擎 3 降级说明]+§4 4.2b 指针+last_reviewed bump）+ checks/README（引擎 3 节+T005 节+last_reviewed bump）+ render_facts.js renderGovBlock 检查链行同步引擎 3 表述+--write 再生 README GOV-FACTS（C5 闭环：--write 后干跑一致+复跑 run_all 0 warning）。**本会话执行系用户明示豁免"每任务新会话"（连续第四次，仅此会话，T004+T005 同批拍板）** -->
  <!-- blocked by: T001（design.md CLI 装包）；与 T003 可并行；与 T005 同改 run_all.js 需串行（或同批落链） -->
  <!-- Windows 已知坑（research.md 决议 42）：pnpm dlx spawn design.md 曾报 os error 193（bin 入口非 Win32 可执行）——npx 通道若复现同型故障，exec 改 `node node_modules/@google/design.md/dist/index.js`（web/ cwd 直调 dist） -->
- [x] T005 [US1] 色值扫描脚本（plan A4，SC-001 机器化）：`checks/scan_hex_colors.js` 新建——扫 `web/src/**/*.{ts,tsx,css}` hex 色值字面量（**精确长度正则** #RGB/#RRGGBB/#RRGGBBAA[3/6/8 位定长]——防宽匹配误伤注释中的 4 位片段如 dept 页 "#8980"），白名单=令牌定义文件（tokens.ts/global.css）+生成类型目录；红绿两态实录（故意在非白名单文件加一处 hex → 脚本 exit 非 0 → 删除复绿）+ 挂 run_all → verify: 绿态 `node checks/scan_hex_colors.js` exit 0；红态实录 exit 非 0 复原复绿（红绿两态防"确认实现式"脚本——000 T7/T12 同款纪律）
  <!-- **完成实录（2026-12-22，PR #105）**：双形态骨架（模块 collectHexFindings+CLI require.main 守卫——prop_name_scan 同型但更简：纯文件递归扫描，无 git 锚定/fail-open 分支）；零依赖纯 Node（CI 与本地同态，CI checks job 无需 web install）。**绿态**：扫描 38 文件 0 hex（实施前 grep 预扫全域仅 tokens.ts colorPrimary 1 处——白名单文件本身，绿态天然成立）；**红态实录**：夹具 web/src/pages/__hex_fixture__.tsx `#a1b2c3` → exit 1 精确列 file:line:value → 删复绿 exit 0（T002 夹具同款）。**实施发现（P2 级，已修）**：脚本头注原用块注释 `/** ... */`，内部 `**/*.{ts,tsx,css}` 字面量的 `*/` 提前终止注释 → SyntaxError——改行注释风格（checks 脚本含 glob 字面量时头注勿用块注释，Pitfall 教训）。**挂接**：run_all 引擎 3 第二 exec（3b；与 3a design.md lint 同段）——挂入后 C5 红（checks 脚本计数 6→7 事实变化）→ render_facts --write 再生 → 复绿（C5 闭环）。**白名单口径注记**：api/types/ 目录前缀匹配（生成类型含契约 example hex 时合法，非 tokens 语义违例）；\b 词界截断防 9 位+粘连误报。**生态先例调研（2026-12-22 用户要求）**：@otfdashkit no-hex-colors error+allowFiles 白名单同构/Shopify Polaris color-no-hex 渐进执法/eslint-plugin-design-tokens 无 autofix（"token 映射是设计决策"）——佐证 plan A4 自研精确正则+白名单方案与成熟规范同构，无需引外部 ESLint 插件（引入=新依赖审查红线+检测面与本仓 TS/antd 消费面重合度低）。**本会话执行系用户明示豁免（连续第四次，同 T004 同批）** -->
  <!-- blocked by: T001；与 T003 可并行；与 T004 同改 run_all.js 需串行（或同批落链）；登录页深蓝品牌区背景（T009 落位）经 tokens.ts 导出常量——见 T009 消解机制 -->

**Checkpoint**（Phase 3 尾）：五管理页+登录页零逐页手改呈现新视觉（FR-012）；浅/深两主题切换无残白残黑（SC-002 部分）；`node checks/run_all.js` exit 0 含三条新链路。

<!-- **Checkpoint 达成记录（2026-12-22，T005 完成时点）**：①零逐页手改新视觉——T003 DOM 断言已证（六页×浅/深 12 截图留用户抽查）；②浅/深两主题无残白残黑——T003 同证（layout rgb(0,0,0)/table rgb(20,20,20) 全深色链）；③run_all exit 0 含新链路——引擎 3 两条（design-md-lint+scan_hex_colors）+引擎 1/2 既有链路全绿（含 C5 事实镜像再生后 0 warning）。**Phase 3（P1 令牌体系）三任务全收口**——T003 令牌落位/T004 验证挂接/T005 色值扫描。 -->

### Phase 4: User Story 2 布局规范（P2）
**Goal**: 统一页面骨架（统一页边距容器+面包屑+页头+可折叠侧栏）。**Independent Test**（spec 原文）：既有五页与首页同屏（≥1280px）走查无横向滚动错乱、面包屑路径正确、侧栏可折叠且状态持久化。

- [x] T006 [US2] PageContainer 与面包屑（plan B5/B7，FR-008/012/015）：`web/src/layouts/main.tsx` Layout.Content 内包 `@ant-design/pro-components` PageContainer（v3 单体包含组件，已装依赖零新增——plan 方案 5）+ 路由 handle 元数据（`web/src/router/index.tsx` 各路由增 `handle: { titleKey: '路由标题 i18n key' }`）+ PageContainer breadcrumb 接 `useMatches()` 自组装面包屑（`web/src/locales/zh.ts`+`en.ts` 新增 **pageHeader/workbench** 两 i18n 键组——plan D15 三键组中的两个；brand 键组归 T009，zh/en 镜像同步）+ 首页路由 index 从 not-implemented 换为 `web/src/pages/workbench.tsx` 新建（PageContainer 骨架页：标题"工作台"+空态说明"内容未来讨论"——spec FR-015 决议 2 口径，文案 t() 化走 workbench 键组）+ 既有五页根级包 PageContainer（每页一层结构包裹——**注意口径**：FR-012"自动焕新"指视觉 token 层零手改，此结构包裹属 FR-008 一次性实施，两者语义不同[plan 风险节已裁定]）→ verify: 四命令全绿 + dev 走查：五页+首页 DOM 断言 `.ant-pro-page-container` 存在 + 面包屑路径与菜单层级一致（如 系统管理/用户管理）+ 1280/1920 两窗口 scrollWidth==innerWidth 无横滚
  <!-- **完成实录（2026-12-22，PR #110）**：四命令全绿（install 幂等/typecheck 0 错[DeepKeyPaths 泛型锚 titleKey 后过——t() 拒绝 string 键的预期拦截面]/lint 0 error 25 warning[全为 no-literal-string 五页存量渐进档——jsx-a11y 三规则回 error 基线后 13 处修复全清零]/build 2.66s 成功——chunk>500kB 既有基线）。**实施形态**：`layouts/app-page-container.tsx` 共享容器（六页复用单点：useMatches 过滤 handle.titleKey 组装 breadcrumb items+title，titleKey 经 DeepKeyPaths<typeof zh> 泛型锚编译期校验——错 key 即红）+`pages/workbench.tsx` 骨架页+路由 8 处 handle+五页根级包裹（每页 2-3 行 diff）；**plan 字面"main.tsx Content 内包"与"五页根级包"两表述按后两处字面+antd Pro 官方范式裁定取每页包裹**（面包屑组装单点化恰符合最少代码纪律）。**a11y 修复纳入（用户拍板 2026-12-22，遵 T002 实录+eslint.config.js 注释登记口径）**：13 处 Table 操作列 `<a onClick>` → `<Button type="link" size="small">`（user×3/role×4/dept×2/tenant×2/tenant-package×2——删除项红色语义经 danger prop 承载，四页 token.colorError 内联 style 与 theme.useToken 孤儿同步清理）；**修复形态经两轮网络调研定案**（jsx-a11y anchor-is-valid 官方"无 href 用 button"推荐+Rome useValidAnchor 同口径+W3C ARIA/MDN"链接导航、按钮操作"语义分工+antd Button type="link" 原生链接变体——四方一致，ProTable 官方 README 旧示例仍用 a 属"文档示例同型的真实缺陷"定性已立不照抄）；eslint 渐进块移除三条 jsx-a11y warn 覆写回全 error 基线，no-literal-string warn 保留（存量迁移独立小任务）。**走查实录（playwright-cli 通道——本会话直接可用，未触发 agent-browser 降级链）**：六页 DOM 断言 `.ant-pro-page-container` 全存在+面包屑与菜单层级一致（系统管理/用户管理、系统管理/角色管理、系统管理/部门管理、**系统管理/租户管理/租户列表**、系统管理/租户管理/租户套餐、首页单级"工作台"）+1280/1920 双窗口无横滚；**实施发现（P2 级，已修）**：租户列表页列集自然宽 1024px 超 PageContainer 后内容宽 936px 页级横滚（1296>1280）——表格容器 overflow visible 撑破页级，`scroll={{ x: 'max-content' }}` 收进表格内部横滚（antd 官方口径，FR-024"次要列横向滚动"预案的首次落地），修后 1280/1280 复绿，其余五页无此问题零改动（手术式纪律）；**a11y 键盘可达活体实证**：Tab 序直达操作列"重置密码" BUTTON（focus 落 table button）→ Enter 激活 → 重置密码弹窗打开（title 含目标用户名）——修复前 `<a>` 无 href 不可 Tab 聚焦不可键盘激活，修复后完整闭环；深色主题面包屑 rgba(255,255,255,.45)/标题 .85 深底可读（darkAlgorithm 派生，SC-002 部分口径）；console 0 errors。走查四截图落 temp/t006-screens/（浅色工作台+用户页、深色用户页+租户列表——**已回签销项（2026-12-22 用户查看后授权删除，已执行）**）。**本会话执行系用户明示豁免"每任务新会话"（连续第五次，仅此会话）** -->
  <!-- blocked by: T003（视觉走查依赖令牌先行——验收依赖） -->
  <!-- **T006b 延伸小任务（2026-12-22，用户拍板"完善前端 UI"+三决策：全浅色/主色暂不调/顶栏 56px；PR #111）**：框架配色全浅色化——`tokens.ts` 增 layoutComponents（headerHeight 56——**antd Layout 组件默认 headerBg/siderBg 写死深藏青不随算法派生**（antd 6 源码 prepareComponentToken 实锚，复审核记 PR-111 P1 修正），浅色框架靠 main.tsx 内联语义 token 覆写 colorBgContainer 达成（随浅/深算法派生双主题自动），bodyBg 走 colorBgLayout 派生无需覆写——**勿删 main.tsx 覆写否则浅色回退顶黑**）+`app-root.tsx` components 合入 Layout token+`main.tsx` 顶栏适配（antd Layout 顶栏默认深藏青"顶黑"系组件默认值——headerBg 显式 colorBgContainer 覆写；文字 colorTextLightSolid→colorText；按钮 ghost→type="text"；顶栏/侧栏加 colorBorderSecondary 细分割线——全浅色框架靠边界分层 Soybean 手法）。**调研依据（三路）**：antd Pro 5 navTheme light+mix/TDesign/Soybean 15k★/Arco 新派默认全浅色，"深色顶栏"开源 admin 默认基本不存在；医疗同类 NutriAgent AI 浅底临床风与 FR-002 低饱和医疗蓝吻合；顶栏主流 48-56px（antd 默认 64 偏高）。**走查实录（playwright-cli）**：浅色三色全命中（顶栏 rgb(255,255,255)+56px/侧栏白/底色 rgb(245,245,245)）+**深色主题自动派生实证**（顶/侧 rgb(20,20,20) 深底+文字白 .85——语义 token 方案兑现，T003"勿手动分叉深色"纪律自动成立）+1280 无横滚回归零问题；色值扫描红线一次命中（注释中 hex 字面量——改写措辞后 0 处）。截图三张落 temp/t006b-screens/（浅色主布局+用户页、深色用户页——**已回签销项（2026-12-22 用户查看后授权删除，已执行）**）。四命令全绿+run_all 三段链绿。**同会话标签栏调研决策登记 pending-rules**（用户三拍板：随首个业务功能做/keep-alive 与持久化启动时讨论——调研结论留档待办区） -->
  <!-- **T006c 延伸小任务（2026-12-22，用户报告"侧栏左边和整个页面四周白边"；PR #112+#113[核记补入]）****：根因=浏览器 body 默认 margin 8px 从未归零——本仓无任何全局 reset（index.html 零样式/global.css 仅 tabular-nums/main.tsx 无 reset 导入；000 T8 手写骨架偏离官方 react-ts 模板（index.css/App.css 从未创建，非移除——000 tasks T8 登记第④条+全历史零 css 删除记录实证）——白边自 001 上线即存在，T006b 改 Layout 内配色治不到[在 Layout 外层]；同根症状：AppShell minHeight 100vh+上下 margin=常驻纵向滚动条）。**调研定案**（用户要求网络+GitHub 充分调研）：antd 官方通道 antd/dist/reset.css（本机 node_modules 实证 246 行 normalize 风格含 body margin 0）——v4→v5 官方迁移文档明文推荐；antd 6 组件自带 scoped reset 不依赖全局 reset（受害仅页面层）；成熟框架全有 reset（Vite 模板/antd Pro/Soybean UnoCSS）本仓唯一缺失。**修复 1 行**：main.tsx 在 global.css 前增 import antd/dist/reset.css（层叠顺序：reset 先生效自定义后覆盖）。**走查实证（playwright-cli）**：body margin 0px+Layout 矩形 (0,0)-(1280,720) 四边贴齐视口；常驻滚动条消失（scrollHeight≤innerHeight）；裸文本字体 sans-serif（T003 观察项顺带改善——原 Times New Roman 衬线）；回归零损害（顶栏白 56px/面包屑/1280 无横滚/浅深两主题）；截图两张 temp/t006c-screens/（浅+深——**已回签销项（2026-12-22 用户查看后授权删除，已执行）**）。**误诊链如实登记**：用户两次追问纠正（首诊误判 Layout 内配色[T006b 改色无效]→二诊误判 PageContainer 40px 内边距→三诊用户明确"侧栏左边+页面四周"后 grep 全仓 CSS 才定位 body margin）——教训：视觉问题先让用户指认位置+亲自看截图，勿隔代码猜 -->
- [ ] T007 [US2] Sider 可折叠（plan B6，FR-009）：`web/src/layouts/main.tsx` Layout.Sider 增 `collapsible` + `collapsed` 受控（useState + 初始化读 localStorage `sider-collapsed`——CSR 直接读无水合问题）+ 折叠写 localStorage 持久化 + 折叠动画走 antd 内建（≤300ms 布局过渡档——FR-018 四档定标）+ `prefers-reduced-motion` 尊重（antd 内建动画自动降级可验）→ verify: 四命令全绿 + dev 走查：折叠触发器点击即时生效 → 刷新页面折叠状态保持（localStorage `sider-collapsed` 断言）→ 展开恢复正常宽度
  <!-- blocked by: T006（同文件改动，PageContainer 先落位再动 Sider） -->
- [ ] T008 [US2] 全局交互基线（plan FR-018/020 落地侧）：`web/src/theme/global.css` 增 `@media (prefers-reduced-motion: reduce)` 全局降级规则（装饰动效移除/功能状态变化保留——spec FR-018 口径）+ `web/src/layouts/main.tsx` 增 skip link（跳到主内容——WCAG 2.4.1：首个 Tab 聚焦可见）+ `web/src/hooks/use-document-title.ts` 新建（useMatches 取 handle.titleKey → document.title 路由联动——WCAG 2.4.2；挂 main.tsx）→ verify: 四命令全绿 + dev 走查：CDP 模拟 reduced-motion 下动效禁用 + Tab 首焦点 skip link 可见可跳 + 路由切换 document.title 变化（如"用户管理"→"角色管理"）
  <!-- blocked by: T006（依赖 handle 元数据与布局落位） -->

**Checkpoint**（Phase 4 尾）：SC-003 六页 1280 断言全过 + 面包屑/折叠/交互基线终验。

### Phase 5: User Story 3 登录页重设计（P3）
**Goal**: 品牌信任第一印象（方向一：低饱和医疗蓝+品牌区）。**Independent Test**（spec 原文）：登录/登出/401 跳转全流程行为与 001 语义完全一致（纯视觉改造零行为变更），双语文案呈现。

- [ ] T009 [US3] 登录页左右分屏重设计（plan C10-C11，FR-010）：`web/src/pages/login/index.tsx` 重构——左品牌区 42%（深蓝背景**经 `web/src/theme/tokens.ts` 导出 brandDeep 常量** `#1E4680`[plan 拍板值——不用满饱和 #1677FF 作大面，白字对比度 12+:1；hex 落令牌定义文件内合法（SC-001 口径），login 页 import 消费**零 hex 字面量**]底+白字：系统名+定位一句话+底部 slogan；`@media (max-width: 900px)` 下隐藏）+ 右表单区 320-380px 垂直居中（**001 全部表单逻辑原样保留**——租户下拉 simple-list 拉取与 tenant-id 注入/token 存取与 401 跳转回携/防双提交锁/表单校验/错误呈现 CommonResult 链路/autocomplete="username"/"current-password"/错误提示不泄露账号存在性——SC-004 红线零行为变更）+ `web/src/locales/zh.ts`+`en.ts` 增 brand.name/brand.tagline/brand.slogan 三键（zh/en 镜像类型同步）→ verify: 四命令全绿 + dev 走查：①admin/admin123 登录跳主布局 ②错误密码 toast+账号保留+停留 ③401 过期回跳（垃圾 token 场景）④语言切换双语呈现 ⑤900px 窗口品牌区隐藏——五场景与 001 T5 验收语义一致（SC-004）；`node checks/scan_hex_colors.js` exit 0（brandDeep 走 token 后登录页零 hex）
  <!-- blocked by: T003（视觉依赖令牌；表单逻辑不动但外层结构依赖 tokens 就位走查）；走查通道同 T003 备注 -->

**Checkpoint**（Phase 5 尾）：SC-004 登录走查四场景全过。

### Final Phase: 收敛与归档（≤10 条 ✓——仅 2 条，只服务本 feature）

- [ ] T010 终验收敛检查（sdd-workflow §4，SC-001~008 全量）：走查六页+登录页 × 浅/深两主题 × 1280/1920 两窗口 + SC-002 200% 缩放抽检（1280px 窗口浏览器缩放，WCAG 1.4.4）+ SC-006 色盲模拟抽检（浏览器色盲滤镜——三重编码验证）+ SC-008 对比度抽检（正文 4.5:1；**主按钮红项=已知缺口如实登记**[#1677FF 白字 4.10:1，用户知情拍板，三处登记一致]）+ FR-019 四态现状核验（以既有五页为基线——空态/加载态现状如实记录，错误态按 GOV.UK 三件套口径评估差距）+ 收敛表填毕（FR-001~024+SC-001~008 逐条结论——本文件底部表 32 行）+ 遗漏/偏差/豁免清单（含走查通道事件[agent-browser daemon 故障史]如实登记）→ verify: `node checks/run_all.js` exit 0（C 系列 specs 状态行与 implement 实态一致）+ 收敛表 32 条零"待验"残留
  <!-- blocked by: T001-T009 全部 -->
- [ ] T011 归档与治理联动（sdd-workflow §5）：`git mv specs/002-ui-design docs/archive/specs/002-ui-design`（001 同款）+ `CODEBUDDY.md` §2 目录地图/specs/README 收口行/根 README 同步（render_facts --write 再生）+ HANDOFF 新段 + pending-rules #5 里程碑条目收口 + CHANGELOG 002 implement 条目 + memory/decisions.md 一行 + DESIGN.md known issue 三处一致性核对（spec 开放问题/DESIGN.md/plan 风险节——归档前最后核对）→ verify: `node checks/run_all.js` exit 0 + C4b/C5 文档货币性检查绿（归档后全链）
  <!-- blocked by: T010 -->

## 收敛检查（implement 末尾必做——T010 填写）

<!-- 逐条对照 spec.md 的 FR，如实填写；不允许静默缺漏（大声失败原则）。 -->

| FR | 状态 | 落点任务 |
|---|---|---|
| FR-001（令牌唯一来源） | | T003 |
| FR-002（低饱和医疗蓝主色） | | T003（#1677FF 先搭后调——已知缺口三处登记） |
| FR-003（纯蓝图表体系） | | 前瞻约束（本功能无图表页——收敛时标注"约束成文无验收面"） |
| FR-004（antd 默认尺寸基线） | | T003（Map/Alias/Component 层零覆写即达标——plan 3a 既有代码实态符合） |
| FR-005（状态三重编码） | | 前瞻约束（收敛时色盲模拟抽检验证设计系统文档承载） |
| FR-006（警示疲劳纪律） | | 前瞻约束（DESIGN.md 使用规则承载） |
| FR-007（色彩预算 ≤5 色） | | T003/T010（走查抽检） |
| FR-008（统一页面容器） | | T006 |
| FR-009（可折叠侧栏） | | T007 |
| FR-010（登录页重设计） | | T009 |
| FR-011（深色可选主题） | | T003+T010（沿用 001 机制零改动——走查复验） |
| FR-012（既有页面自动焕新） | | T003（token 层）+T006（结构包裹口径——plan 风险节裁定） |
| FR-013（i18n 文案规则） | | T002（工具链+渐进档） |
| FR-014（对比度目标） | | T010（SC-008 抽检；主按钮已知缺口如实登记） |
| FR-015（工作台定位预留） | | T006 |
| FR-016（合规视觉约定） | | 前瞻约束（无此类页面——收敛标注） |
| FR-017（中文字体栈） | | T003 |
| FR-018（动效纪律） | | T007/T008（折叠动画+reduced-motion 降级） |
| FR-019（四态齐备） | | T010（以既有五页核验现状作基线——spec 口径） |
| FR-020（WCAG 2.2 AA 基线） | | T002（jsx-a11y）+T008（skip link/title）+T010（缩放抽检） |
| FR-021（UI 文案规范） | | 前瞻约束+收敛抽检 |
| FR-022（图标库纪律） | | 前瞻约束（@ant-design/icons 已在用） |
| FR-023（DESIGN.md 三层防线） | | T004（文件已在 plan 相位落盘+验证挂接+指针行） |
| FR-024（自适应布局） | | T006（桌面弹性）+T010（1920 走查；手机层前瞻约束） |

| SC | 状态 | 落点任务 |
|---|---|---|
| SC-001（零硬编码 hex） | | T005（扫描脚本机器断言）+T009（brandDeep 走 token 消解） |
| SC-002（两主题走查可读+200% 缩放） | | T003（主题机制）+T010（终验+缩放抽检） |
| SC-003（≥1280px 无横滚+面包屑+折叠持久） | | T006/T007（实施）+T010（终验） |
| SC-004（登录行为零回归） | | T009（五场景走查） |
| SC-005（i18n 防线生效） | | T002（lint 渐进档+红绿夹具） |
| SC-006（色盲模拟可辨） | | T010（抽检——三重编码验证） |
| SC-007（typecheck/lint/build+治理链全绿） | | 各任务 verify 常态+T010（终验复跑） |
| SC-008（对比度抽检 AA） | | T010（抽检；主按钮已知红项如实登记） |

- 遗漏/偏差清单（implement 逐条核销或转正）：
- 用户豁免项（如有）：

<!-- 走查通道纪律（全任务通用）：优先 agent-browser；daemon 故障 60s 止损降级 playwright-cli（001 T11 先例——六次故障史 T8/T9/T11/T13 触发）；视觉目验 agent 视觉通道不可用时降级 DOM/CSS 断言+截图留用户抽查（001 T11/T13 先例） -->
<!-- 走查前置条件（T003/T006/T007/T008/T009/T010 通用）：docker compose up -d 双容器 healthy（13306/16379）+ 后端启动 48080（健康检查 curl -sf http://localhost:48080/actuator/health 返回 "status":"UP"——000 T5 实录口径）+ corepack pnpm dev（127.0.0.1:5173） -->
<!-- 密度回退权（pending-rules 2026-12-21 条）：implement 全程 antd 默认尺寸；用户实测反馈密度不足时一句话恢复原纪律或启用 compact——两向改动一行级 -->
