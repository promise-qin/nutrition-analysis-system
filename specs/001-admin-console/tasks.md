# Tasks: 001-admin-console（管理端基础）

<!-- last_reviewed: 2026-12-16（tasks 相位起草：13 任务拆解——plan.md 方案点 A-F → FR/SC 映射 + 六路成熟规范调研结论（antd 静态方法陷阱/ProTable request 分管/i18n 先行/401 单飞锁/loader 守卫模式/任务粒度口径）；其中 ProTable 管列表分页+SWR 管非分页数据、i18n 框架层前移至登录页前两项经用户拍板（2026-12-16）；同日 implement 启动：T1 勾选（PR #73）+Status 行 In Progress；同日 T2 完成（PR #74）勾选+T3/T5 行回跳口径修正（loader redirect 无法携 location.state→from query，T2 相位调研+用户拍板）） -->

**Status**: In Progress（2026-12-16 implement 启动——tasks 已过用户评审门（PR #72）；T1 完成（PR #73）、T2 完成（PR #74）、T3 完成（PR #75）、T4 完成（PR #76），T5 起）

**Input**: specs/001-admin-console/spec.md（Approved，PR #70）+ plan.md（Approved，PR #71——含 2026-12-16 tasks 相位注记：D8 数据分工澄清与 i18n 前移）；成熟规范调研（2026-12-16 六路 web/GitHub 检索，结论入各任务行）。implement 每任务新会话（sdd-workflow §4）。

**任务→用户故事映射**：P1 登录与主布局 = T1-T6；P2 用户与角色管理 = T7-T8；P3 部门与租户管理 = T9-T10；横切 = T4（i18n 框架层，P1 文案前置）/ T11（深色模式）/ T12（租户隔离验证，P3 核心安全验收）/ T13（收敛检查）。

**实施策略**：Incremental（单人增量式——P1 框架骨架 → P2 管理面 → P3 租户体系，每完成一个故事相位即可验证；spec-kit 三策略选型依据=团队规模匹配，单人勿选 Parallel）。

## 任务清单

- [x] T1  前端依赖与代理（plan A2）：`web/package.json` 四新增依赖精确钉版（react-router@7.18.7 / swr@2.5.1 / **i18next@27.2.12** / react-i18next@18.0.3——plan §技术约束已逐包 registry 核查；**2026-12-16 tasks 相位复核修正：i18next 原 plan 核查版 27.2.13 发布于 2026-12-15（0 天冷却），pnpm 12 minimumReleaseAge 默认 1440 分钟会拦截（T11 eslint 10.17.0 同型坑），改锁 27.2.12（2026-12-11 发布，4 天冷却，同 minor 线、MIT/维护者/engines 逐项复验）**；精确钉版无 `^`，ADR 002 版本链锁定纪律）；`web/vite.config.ts` 增 dev 代理 `server.proxy['/admin-api'] → http://127.0.0.1:48080`（后端默认端口 48080 实锚 `server/yudao-server/src/main/resources/application-local.yaml`；dev 态同源规避 CORS，生产态 nginx 反代同构） → verify: `cd web && COREPACK_NPM_REGISTRY=https://registry.npmmirror.com corepack pnpm install && corepack pnpm typecheck && corepack pnpm lint && corepack pnpm build` 四命令全部 exit 0；`grep -c '"react-router": "7.18.7"' web/package.json` 输出 1（钉版形态无 `^`）<!-- 2026-12-16 完成（PR #73）：四命令全绿 + 钉版 grep=1 + 锁文件零 27.2.13；代理行为实测挂 T5 -->
- [x] T2  fetch client 薄封装（plan B4，~100 行，`web/src/api/client.ts`）：baseURL `/admin-api`；请求头两类分开注入（① `Authorization: Bearer <token>`——token 白名单端点跳过（/login、/refresh-token、租户识别三端点）；② `tenant-id`——全请求携带，自 localStorage 读取）；CommonResult 解包（HTTP 恒 200，`code !== 0` 抛业务错误携带 code+msg，`code === 0` 返回 data）；**业务码 401 拦截**（清 token → 跳登录页携回跳地址）+**并发单飞锁**（多个请求同时 401 只跳一次——成熟拦截器模式）+403 提示无权限不跳转（API 层与路由守卫双线）；**message 经 antd `<App>` 的 `App.useApp()` holder 桥**（antd 官方明示静态 `message.error` 不经 ConfigProvider——深色模式/locale 不生效，FR-009 错误呈现与 SC-005 走查依赖此模式）；统一错误呈现展示后端中文 msg 不裸抛异常 → verify: `cd web && corepack pnpm typecheck && corepack pnpm lint && corepack pnpm build` 三命令 exit 0（行为验证挂 T5/T6 端到端走查——登录失败提示/过期跳转场景）          <!-- 2026-12-16 完成（PR #74）：三命令全绿（过程修正 antd 官方 holder 示例的 render 赋值形态→useEffect，react-hooks/globals 规则）；holder 桥拆 feedback.ts；T2 相位调研补 GET params 序列化（T7 ProTable 分页即用）与 401 整页跳转 from query 口径（用户拍板，随附 T3/T5 行修正）；行为验证挂 T5/T6 -->
- [x] T3  路由骨架（plan A1，`web/src/router/`）：`createBrowserRouter` + `RouterProvider`（react-router 7 data 模式）；登录页 `/login` 独立路由；主布局为 pathless layout route（`<Outlet/>` 承载子路由）；**认证守卫**：主布局 layout route 的 loader 单点判（localStorage 无 accessToken → `redirect('/login?from=' + pathname)` 携回跳地址——**2026-12-16 T2 相位调研修正：loader 的 redirect() 无法携带 location.state，from query 为 react-router 官方 FAQ loader 守卫模式**；不启用 `future.v8_middleware` future flag，loader 守卫为 7.18.7 稳定模式）；路由级 `lazy` 属性动态 import 代码分割（官方推荐）；静态路由组件注册表 + 未映射 path 渲染"未实现"占位页（plan 有意决策：001 范围固定五管理面，动态注册的灵活性无消费场景）；根组件 antd `<App>` 组件包裹（T2 holder 桥的 React 树侧落点） → verify: `cd web && corepack pnpm build` exit 0；dev 手动：`corepack pnpm dev` 后浏览器访问 `http://127.0.0.1:5173/`（无 token 态）→ 重定向到 `/login`（FR-001 场景 3 的守卫面）          <!-- 2026-12-16 完成（PR #75）：三命令全绿+懒 chunk 三分离（login/main布局/not-implemented）；dev 走查四态实录（agent-browser 真浏览器）：无 token 访问 / 与 /system/user 重定向 /login?from=%2F...（from 携带）、塞 token 守卫放行渲染占位页；路由模块 route.lazy 官方约定（具名导出 Component）；ErrorBoundary 独立文件（react-refresh 混合导出拦截）；App.tsx 骨架页退役，main.tsx 挂 antd App+AppFeedbackBridge（T2 桥闭合） -->
- [x] T4  i18n 框架层 + SWR 全局配置（plan E11+B5，`web/src/i18n.ts` + `web/src/locales/`）：i18next + react-i18next 静态资源 zh/en（**前移至登录页前**——react-i18next 官方口径"入口处一次性初始化，先于渲染"，登录页/主布局文案从第一行即 t() 化，用户拍板 2026-12-16）；main.tsx 入口导入先于渲染；antd `ConfigProvider locale` zh_CN/en_US 随语言联动；语言切换持久化 localStorage；业务页面文案维持中文（spec FR-011 非目标：全量 key 化）；**SWRConfig 全局配置**（fetcher 绑 T2 wrapper，`revalidateOnFocus` 默认关——B 端防误刷）+ 数据分工注记落 `web/src/api/`（**用户拍板 2026-12-16：ProTable request 管列表分页（官方设计接口），SWR 承载非分页数据**——菜单/权限信息/租户下拉/详情；增删改后 `mutate` 精准失效） → verify: `cd web && corepack pnpm typecheck && corepack pnpm lint && corepack pnpm build` 三命令 exit 0；dev 走查：临时壳页文案中英切换即时生效 + 刷新后沿用（localStorage 持久化）+ antd 组件 locale 联动（空表态文案语言跟随）          [P]  <!-- 2026-12-16 完成（PR #76）：三命令全绿（+install：dayjs@1.11.23 显式钉版——用户拍板 dayjs locale 纳入 T4，从传递依赖提直接依赖，锁文件 1110 行唯一收敛版本；registry 核查口径 antd 官方日期库）；agent-browser 四态走查全过——①zh 态中文文案+Empty"暂无数据"+document.lang=zh ②点切换按钮即英文（标题/Empty/button 三联动+document.lang=en）③刷新 en 沿用（localStorage 持久化）④--init-script 覆写 navigator.language=en-US 清存储首访即英文（检测路径实证；zh 兜底路径同日先验）；t() 类型安全官方完整模式（i18next.d.ts CustomTypeOptions，错 key 编译红+键补全）；六路成熟规范调研（i18next v27 升级公告/TS 文档/useTranslation/React options/antd i18n/SWR 全局配置+三成熟管理台项目同构佐证）；用户三项拍板：dayjs 纳入、官方完整类型模式、SWR shouldRetryOnError 保持默认 true（重试×toast 叠加观察挂 T5/T6 首个消费方）；过程修正两处——en.ts DeepMutable 镜像（zh as const 字面量与跨语言值赋值冲突，仅保键形状）、AppRoot 拆独立文件 src/app-root.tsx（react-refresh/only-export-components 第三次拦，T2 feedback.ts/T3 error-boundary.tsx 同型坑）；临时切换按钮保留至 T6 顶栏真按钮落地 -->
- [ ] T5  登录页（plan C6，`web/src/pages/login/`）：租户下拉（`GET /system/tenant/simple-list` 匿名拉取启用租户 {id,name}——@PermitAll+@TenantIgnore 端点；选中 id 持久化 localStorage 并注入后续请求头）；账号密码表单（antd Form 必填校验，文案 t() 化）；提交 `POST /system/auth/login` 存 accessToken/refreshToken 跳主布局（**优先回跳 `from` query 参数地址，无 from 跳主布局——FR-001 场景 3 闭环，2026-12-16 T2 相位与 loader 守卫统一口径**）；登录失败统一错误呈现（FR-009 链路）且不清空已输入账号（场景 2）；**无验证码**（FR-008：后端 `yudao.captcha.enable` 本地已关，前端不发送 `captchaVerification`）→ verify: 前置 `docker compose up -d` 双容器 healthy + 后端启动（48080，健康检查 `curl -sf http://localhost:48080/actuator/health` 返回含 `"status":"UP"`——000 T5 实录口径）；`corepack pnpm dev` 后浏览器手动两场景：①正确凭证（admin/admin123，实测确认——plan F 口径）登录 → 跳主布局且顶栏显示用户信息；②错误密码提交 → 页面提示认证失败、停留登录页且账号输入保留          <!-- blocked by: T2, T3, T4 -->
- [ ] T6  主布局（plan C7，`web/src/layouts/` + `web/src/hooks/use-auth.ts`）：登录成功后 `GET /system/auth/get-permission-info` → `menus`（MenuVO 树）映射 antd Menu items（name/icon/path/children 递归）；顶栏：用户信息（user.nickname）+ 登出（调 `POST /system/auth/logout`，**API 失败仍清本地态跳登录**——芋道同款容错，防登出被后端异常卡死）+ 主题切换按钮 + 语言切换按钮（文案 t() 化）；菜单 ↔ 静态路由注册表映射（未映射 path 走占位页——T3 既有机制） → verify: dev 手动（前置同 T5）：登录 → 侧边菜单按 admin 权限渲染（系统管理面可见）→ 点击菜单项路由切换正常 → 登出 → 清本地 token 回登录页 → 再访问受保护 URL 被守卫拦截（FR-002 全链）          <!-- blocked by: T5 -->
- [ ] T7  用户管理页 + usePermission hook（plan D8-D9，`web/src/pages/user/` + `web/src/hooks/use-permission.ts`）：ProTable 分页列表（**request 直调 T2 client wrapper，分页/筛选由 ProTable 接管**——T4 落定的数据分工）；创建/编辑（ModalForm+ProForm，契约类型直接引用 `src/api/types/`）/启停（`update-status`，停用即时生效——后端 validateUserStatus 拒绝登录）/重置密码/分配角色；usePermission 按 `permissions` 字符串数组判定（`system:user:create` 等）按钮 disabled/隐藏 → verify: dev 手动（前置同 T5）：SC-001 全链——纯 UI 新建用户（必填校验：空提交被阻断逐字段提示）→ 列表出现新记录状态启用 → 为新用户绑定角色 → 新账号登录 → 权限生效（可见/不可见特定菜单与按钮）；再手动停用该用户 → 其登录被拒（FR-003 三场景）+ `cd web && corepack pnpm build` exit 0          <!-- blocked by: T6 -->
- [ ] T8  角色管理页（plan D8，`web/src/pages/role/`）：ProTable CRUD；**菜单权限分配**（`POST /system/permission/assign-role-menu`——MenuVO 树勾选 Tree 组件，勾选持久化后绑定用户下次登录生效）；删除带确认（绑定用户时级联解除——后端 processRoleDeleted 既有；内置角色删除被拒返回可读原因） → verify: dev 手动（前置同 T5）：①修改角色菜单权限 → 绑定用户重新登录导航菜单随之变化（FR-004 场景 3 与 T7 独立测试链）②删除绑定用户的角色 → 提示确认 → 级联解除后删除成功、该用户登录不再见原角色菜单 ③删除内置角色（super_admin）→ 拒绝并返回可读原因（FR-004 三场景）          <!-- blocked by: T7 -->
- [ ] T9  部门管理页（plan D8，`web/src/pages/dept/`）：树形展示（Tree 组件）+ 新增/编辑/删除；删除含子部门被拒提示可读原因（芋道既有约束）；绑定用户后端不拦（spec Edge Cases 口径——前端确认提示属增强项不进验收） → verify: dev 手动（前置同 T5）：①新增子部门 → 树形展示即时一致 ②编辑部门名 → 持久化 ③删除含子部门的部门 → 拒绝并提示原因（FR-005 三场景）          [P]（blocked by: T6）
- [ ] T10  租户管理 + 租户套餐页（plan D8，`web/src/pages/tenant/` + `web/src/pages/tenant-package/`）：租户 CRUD + 套餐绑定（TenantSaveReqVO：packageId，自带 username/password 管理员初始账号字段）+ 启停（停用后 validTenant 1 分钟缓存窗口——验收含 ≤1min 容差）；租户套餐简单 CRUD（菜单权限集合勾选） → verify: dev 手动（前置同 T5）：①创建租户绑套餐（含管理员账号）→ 用该管理员登录成功（租户下拉出现新租户）②停用该租户 → 等待 ≤1 分钟 → 该租户登录被拒且既有会话后续请求被拒（FR-006 两场景，容差口径）③租户套餐 CRUD 走查          [P]（blocked by: T6）
- [ ] T11  深色模式（plan E10，`web/src/theme/` + `web/src/hooks/use-theme.ts`）：`ConfigProvider theme.algorithm` 切 darkAlgorithm/defaultAlgorithm（antd 官方换肤唯一入口）；antd 6 纯 CSS Variables 模式（主题切换无需重算样式）；`html[data-theme]` + `color-scheme` 属性同步原生控件明暗；Shell div 铺 `colorBgLayout`（antd CSS 变量挂 ConfigProvider 渲染 div，body 取不到 `--ant-*`——生产案例实证陷阱）；localStorage 持久化 + 无选择时 `matchMedia('(prefers-color-scheme: dark)')` 跟随系统偏好；**theme 恒传对象不传 undefined**（antd FAQ：undefined↔object 切换触发组件重挂载）；Design Token only 禁硬编码色（`theme.useToken()` 取值，PR 走查承载） → verify: dev 走查（前置同 T5）：①主题切换即时生效于登录页+主布局+已建成页面 ②刷新后沿用（持久化）③清除 localStorage 选择 → 跟随系统偏好（改系统深浅色设置验证）④深浅两态全部已建页面可读（SC-005 口径，最终全页终验挂 T13）          [P]（blocked by: T6）
- [ ] T12  租户隔离验证脚本（plan F12 / FR-007 / SC-002，`checks/tenant_isolation.js` 独立 Node 脚本，node ≥22 原生 fetch，**spec 开放问题定夺：checks/ 脚本形态，不引入 vitest**）：前置 compose 双 healthy + 后端 48080；断言组①登录联通（tenant-id 头缺失登录被拒 / 错误密码业务码非 0 / 正确凭证登录成功）；断言组②隔离负向（核心）——**测试租户自建路径**（不依赖种子凭证：租户 1 的 admin 登录 → createTenant 自建测试租户 A/B（TenantSaveReqVO 自带 username/password，服务端自动建角色+管理员+BCrypt 密码）→ 两租户各自凭证登录 → A 租户会话请求 B 租户用户详情 → 业务码非 0（CommonResult 形态 HTTP 恒 200）；A 租户用户列表仅含本租户用户）；幂等注意：测试租户名固定，重复执行先清理或复用；手动执行不接 run_all 链（run_all 零后端依赖既有设计不破坏） → verify: 绿态 `node checks/tenant_isolation.js` exit 0（断言全过输出红绿摘要）；红态实录：临时改脚本断言（如期望错误码改 0）→ 同命令 exit 非 0 → 复原复绿（红绿两态防"确认实现式"脚本）          [P]（仅依赖后端活实例，可与前端任务并行）
- [ ] T13  收敛检查（implement 末尾必做，sdd-workflow §4）：逐条对照 spec.md FR-001~FR-011 与 SC-001~SC-005——遗漏/偏差/豁免如实列出（大声失败原则，不允许静默缺漏）；SC-005 全页深浅两态终验（T7-T10 全部页面建成后统一走查）；SC-004 静态管线终验；FR 与任务落点对照表填毕 → verify: 收敛检查表填毕且每条有结论；`node checks/run_all.js` exit 0（C 系列：specs 状态行与 implement 实态一致）          <!-- blocked by: T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12 -->

## 收敛检查（implement 末尾必做）

<!-- 逐条对照 spec.md 的 FR，如实填写；不允许静默缺漏（大声失败原则）。 -->

| FR | 状态 | 落点任务 |
|---|---|---|
| FR-001（登录认证） | 待验 | T3（守卫）/ T5（登录场景 1/2）/ T2（401 拦截） |
| FR-002（主布局与导航） | 待验 | T6 |
| FR-003（用户管理） | 待验 | T7 |
| FR-004（角色管理） | 待验 | T8 |
| FR-005（部门管理） | 待验 | T9 |
| FR-006（租户管理） | 待验 | T10 |
| FR-007（租户隔离负向验证） | 待验 | T12 |
| FR-008（登录方式：仅账号密码，验证码已退出范围） | 待验 | T5（无验证码形态）——退出项挂"管理台上线部署前"（pending-rules） |
| FR-009（错误口径统一） | 待验 | T2（CommonResult 解包+统一呈现） |
| FR-010（深色模式） | 待验 | T11 |
| FR-011（国际化框架层） | 待验 | T4 |
| SC-001（纯 UI 全程） | 待验 | T7（全链走查） |
| SC-002（隔离验证脚本化） | 待验 | T12 |
| SC-003（≥1280px 无横向滚动错乱） | 待验 | T7-T10 各页面走查 + T13 终验 |
| SC-004（typecheck/lint/build+契约断言全绿） | 待验 | T1-T11 各任务 + T13 终验 |
| SC-005（深浅两态全页可读） | 待验 | T11（机制）+ T13（全页终验） |

- 遗漏/偏差清单（起草时预登记，implement 时逐条核销或转正）：
  - FR-008 验证码退出范围（AJ-Captcha 滑块接入与"零新依赖"前提冲突，用户拍板挂"管理台上线部署前"与登录防暴力破解同批——memory/pending-rules.md #9/#10）
  - 盲区④会话续期维持"到期重登"（业务码 401 只清态跳登录；refresh-token 静默续期属盲区暂缓项——plan 风险节口径）
  - 盲区⑤401 全局拦截最小实现（API 层+路由守卫双线——T2/T3 承载；盲区①②③⑥维持暂缓遇相关模块再议）
  - antd message holder 桥（T2）若实现复杂度超预期，fallback 为接受 message 不随主题/locale（SC-005 走查时如实登记偏差）——首选正确模式
  - 后端错误消息硬编码中文（spec 已知边界：界面切英文后后端错误仍中文，不进本功能）
  - 菜单 path ↔ 路由注册表失配由"未实现"占位页兜底（plan 风险：种子菜单 path 对齐 implement 相位实测）
- 用户豁免项（如有）：
