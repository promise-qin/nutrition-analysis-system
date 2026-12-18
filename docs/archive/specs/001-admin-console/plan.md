# Plan: 001-admin-console（管理端基础）

<!-- last_reviewed: 2026-12-16 -->

**Status**: Approved (2026-12-16 用户委托 agent 基于事实审视后确认——三轮打磨：①起草（registry 核查+四路成熟规范调研）；②证伪式复审修 P1×2（端口 18080→48080 实锚 application-local.yaml；"401"拦截改落 CommonResult 解包层——芋道无 HTTP 401，AuthenticationEntryPointImpl 恒 200+业务码）+P2×3（SC-002 种子口径/白名单分段/静态路由差异声明）；③终态逐断言核验（assign-role-menu 端点 26893 行实锚、用户端点路径 create/update/update-status/update-password 实锚）；run_all 全绿)
**Input**: specs/001-admin-console/spec.md（Approved + 同日 plan 相位修正——FR-008 验证码退出范围，PR #70 演进链）；ADR 002 全部约束（React 18/契约同步/版本钉版）；依赖 registry 核查（2026-12-16）；四路成熟规范调研（芋道官方前端请求层/OWASP token 存储/react-router 7 官方模式/antd 6 主题与 i18n）

## 技术约束

- **技术栈**：React 18.3.1 + TypeScript 5.9 + Vite 8.4.2 + antd 6.7.3 + ProComponents 3.1.16-1（000 骨架既有，ADR 002）。**新增依赖四件、全部精确钉版（无 `^`，ADR 002 版本链锁定纪律）**：
  - `react-router@7.18.7`——registry 核查：latest 8.5.4 的 peerDeps `react >=19.2.7` 与本仓 React 18.3.1 冲突；7.18.7 peerDeps `react >=18` 兼容、engines `node >=20`；MIT、Remix Software、SLSA provenance、maintainers brophawg11/mjackson
  - `swr@2.5.1`——已是 pro-components@3.1.16-1 传递依赖（提为直接依赖以稳定 API 面）；peerDeps `react ^16.11||^17||^18||^19` 兼容；MIT、vercel、provenance
  - `i18next@27.2.12` + `react-i18next@18.0.3`——react-i18next peerDeps `react >=18` + `i18next >=27.0.1` 均满足；i18next engines `node >=22`（本仓 ≥22.12 兼容）；MIT、maintainers jamuhl/adrai、provenance。**2026-12-16 tasks 相位复核修正：原核查版 27.2.13 发布于 2026-12-15（0 天冷却），pnpm 12 minimumReleaseAge 默认 1440 分钟会拦（T11 eslint 同型坑），改锁 27.2.12（2026-12-11 发布，同 minor 线，元数据逐项复验）**
- **架构**：纯前端消费既有 API（spec 假设：零后端改动、零新契约）。Vite dev 代理 `/admin-api` → `http://127.0.0.1:48080`（**后端默认端口 48080**，`application-local.yaml:2`——复审修正：初稿误写 18080，该端口是 T5 验证端口覆盖机制的临时参数非运行配置）。类型一律取 `src/api/types/` 契约生成物（frontend-web 规则 §3，gen:api 管线复用）。web/src 目录结构：`api/`（client+手写类型）、`router/`、`layouts/`、`pages/`、`locales/`、`hooks/`、`theme/`（kebab-case 文件名，CODEBUDDY §5）。
- **数据**：无新数据模型（59 表均为芋道既有）。前端持久化仅 localStorage 四键（accessToken/refreshToken/主题/语言）+ 租户选中 id；XSS 边界见风险节。
- **合规**：每请求携带 `tenant-id` 请求头（TenantSecurityWebFilter 每请求强制校验，spec 假设）；租户隔离负向验证脚本化（SC-002）；Design Token only 禁硬编码色（FR-010）。

## 技术方案

参照成熟规范：请求层/租户头注入/白名单模式参照芋道官方前端（yudao-ui-admin-vue3 `src/config/axios/service.ts`——消费同一套 /admin-api 契约，方案等价物在 fetch wrapper 实现）；路由模式参照 react-router 7 官方 data 模式；主题参照 antd 6 官方 ConfigProvider + 生产案例陷阱规避。

### A. 基础设施（→ FR-001/FR-002/SC-003）

1. **路由**（react-router 7 data 模式，官方三模式中选 data：SPA 无 SSR 需求，获 loader/错误边界能力且保架构控制权）：
   - `createBrowserRouter` + `RouterProvider`；登录页 `/login` 独立路由；主布局为 pathless layout route（`<Outlet/>` 承载子路由），受保护子路由挂其下
   - **认证守卫**：**主布局 layout route 的 loader 单点判**（一次判断全树子路由生效，非每子路由各自 loader）——判 localStorage 无 accessToken → `redirect('/login')` 并携回跳地址（`location.state.from`，react-router 官方 authentication 教程模式——会话过期场景 3 的实现载体）；可选增强：守卫内结合 expiresTime 客户端预判（省一次业务码 401 往返）——implement 相位定夺，不预设
   - **代码分割**：路由级 `lazy` 属性动态 import（官方推荐）
2. **Vite 代理**：`vite.config.ts` 增 `server.proxy['/admin-api'] → http://127.0.0.1:48080`（dev 态同源，规避 CORS；生产态 nginx 反代同构）
3. **目录结构**：`src/api/`（fetch wrapper + 端点函数 + SWR hooks）、`src/router/`、`src/layouts/`（主布局/登录布局）、`src/pages/`（login/user/role/dept/tenant/tenant-package）、`src/locales/`、`src/hooks/`（useAuth/useTheme/useLocale）、`src/theme/`

### B. API client 层（→ FR-009/SC-001）

4. **fetch 薄封装**（~100 行，`src/api/client.ts`，零新依赖——芋道官方 axios 方案的功能等价物）：
   - baseURL `/admin-api`；**请求头注入（两类分开）**：① `Authorization: Bearer <token>`——token 注入白名单端点跳过（/login、/refresh-token、租户识别三端点——@PermitAll 无需 token）；② `tenant-id`——全请求携带（租户 id 自 localStorage 读取，登录前由租户下拉写入——芋道官方同款链路；@TenantIgnore 端点带了也无感）
   - **CommonResult 解包**：HTTP 恒 200，业务码在响应体——`code !== 0` 抛业务错误（携带 code+msg，供统一呈现）；`code === 0` 返回 `data`
   - **业务码 401/403 拦截**（盲区⑤最小实现；**复审修正：芋道无 HTTP 401**——`AuthenticationEntryPointImpl` 经 `ServletUtils.writeJSON` 只写响应体不设 HTTP 状态码，"401"是 `GlobalErrorCodeConstants.UNAUTHORIZED` 业务码，拦截必须落在 CommonResult 解包层而非 fetch 的 `response.status` 分支——后者仅保留网络错误/HTTP 5xx 处理）：解包遇 `code === 401` → 清 token → 跳登录页（携当前地址回跳）；`code === 403` → 提示无权限不跳转——API 层与路由守卫双线防"报错不跳转"（芋道官方 vue3 拦截器判 `res.data.code === 401` 同型逻辑的 fetch 等价）
   - **统一错误呈现**（FR-009）：antd `message.error` 展示后端 msg（中文，已知边界——spec 假设后端硬编码中文），不裸抛异常给用户
5. **SWR 全局配置**（`SWRConfig` 全局 fetcher 绑 wrapper）：管理页列表/详情的服务端状态缓存与重新验证（`revalidateOnFocus` 默认关——B 端管理台防误刷）；增删改操作后 `mutate` 精准失效

### C. 认证与主布局（→ FR-001/FR-002/FR-008）

6. **登录页**（`src/pages/login/`）：
   - 租户下拉（`/system/tenant/simple-list` 匿名拉取启用租户 {id,name}——三端点均 @PermitAll+@TenantIgnore，源码核实；选中 id 持久化 localStorage 并注入后续请求头——芋道官方 vben 前端同款交互）
   - 账号密码表单（antd Form，必填校验+错误提示不清空账号——场景 2）→ `POST /system/auth/login` → 存 accessToken/refreshToken → 跳主布局
   - 登录失败：后端业务码非 0 → 统一错误呈现（FR-009 链路）
   - **无验证码**（spec FR-008 修正：后端 `yudao.captcha.enable` 本地已关、前端不发送 `captchaVerification`）
7. **主布局**（`src/layouts/`）：
   - 登录成功后 `GET /system/auth/get-permission-info` → `menus`（MenuVO 树）映射 antd Menu items（name/icon/path/children 递归）；顶栏：用户信息（user.nickname）、登出（调 `POST /system/auth/logout`，**API 失败仍清本地态跳登录**——芋道同款容错，防登出被后端异常卡死——FR-002）、主题切换按钮、语言切换按钮
   - **菜单 ↔ 路由映射**：前端维护静态路由组件注册表（menu path → 懒加载组件）；种子菜单中未映射的 path（非首批范围的管理面）渲染"未实现"占位页——导航不 404

### D. 管理页（→ FR-003/FR-004/FR-005/FR-006）

8. **五管理面**（`src/pages/`，ProTable + ModalForm/ProForm CRUD 模式）：
   - 用户管理：分页列表（**ProTable `request` 直调 client wrapper，分页/筛选由 ProTable 接管**——2026-12-16 tasks 相位用户拍板澄清：原稿"分页列表（SWR）"措辞与 ProTable 官方设计接口（request 自管分页触发重请求）有解释分歧，定案为 ProTable 管列表分页、SWR 承载非分页数据（菜单/权限信息/租户下拉/详情），SWRConfig 引入决策不变）/创建/编辑/启停/重置密码/分配角色（`/system/user/create`、`/system/user/update`、`/system/user/update-status`、`/system/user/update-password` 等 33 个 system 控制器既有端点，openapi.json 契约类型直接引用）；停用即时生效（后端 validateUserStatus 拒绝登录）
   - 角色管理：CRUD + **菜单权限分配**（`/system/permission/assign-role-menu`——MenuVO 树勾选 Tree 组件）；删除带用户时级联解除（后端 processRoleDeleted 既有）；内置角色删除被拒（FR-004）
   - 部门管理：树形展示（Tree）+ 新增/编辑/删除（含子部门拒绝——后端既有约束）
   - 租户管理：CRUD + 套餐绑定（TenantSaveReqVO：packageId）+ 启停（停用后 validTenant 1 分钟缓存窗口，spec 验收含容差）
   - 租户套餐：简单 CRUD 列表（菜单权限集合勾选）
9. **按钮级权限**：`usePermission` hook 按 `permissions` 字符串数组判定（`system:user:create` 等），按钮 disabled/隐藏

### E. 主题与国际化（→ FR-010/FR-011）

10. **深色模式**（`src/theme/` + `useTheme` hook）：
    - `ConfigProvider theme.algorithm` 切 darkAlgorithm/defaultAlgorithm（antd 官方换肤唯一入口）；`html[data-theme]` + `color-scheme` 属性同步原生控件（滚动条/输入框）明暗
    - **antd 6 默认纯 CSS Variables 模式**（v6 官方口径：@ant-design/cssinjs 纯 CSS 变量架构，主题切换无需重算/重注入样式；`theme.useToken()` 另返回 `cssVar` 对象可直接取变量名）——主题切换性能天然占优，无需额外配置
    - **Shell div 铺 `colorBgLayout`**（生产案例实证陷阱：antd CSS 变量挂 ConfigProvider 渲染的 div 上，body 取不到 `--ant-*` 变量——底色不可写 body）
    - localStorage 持久化 + 无选择时 `matchMedia('(prefers-color-scheme: dark)')` 监听系统偏好（FR-010 三条全落位）
    - Design Token only：组件色值一律 `theme.useToken()` 取，禁硬编码（PR 走查为主；implement 相位评估 stylelint 规则可行性，不强预设）
11. **i18n 框架层**（`src/locales/`）：i18next + react-i18next，`useTranslation` 覆盖登录页+主布局框架文案（表单标签/按钮/菜单标题框架件）；antd `ConfigProvider locale` zh_CN/en_US 随语言联动；选择持久化 localStorage；**业务页面文案维持中文**（spec FR-011：全量 key 化属非目标）；后端错误消息中文属已知边界（spec 假设）
    - **任务顺序注记（2026-12-16 tasks 相位用户拍板）**：i18n 框架层前移至登录页之前实施（react-i18next 官方口径"入口处一次性初始化，先于渲染"——后引入=登录页/主布局文案先写中文再 t() 化的双倍工）；本节技术内容不变，仅实施顺序调整

### F. 租户隔离验证脚本（→ FR-007/SC-002）

12. **`checks/tenant_isolation.js`**（独立 Node 脚本，node ≥22 原生 fetch——**spec 开放问题就此定夺：checks/ 脚本形态，不引入 vitest**）：
    - 前置：compose 双容器 healthy + 后端启动（48080）
    - 断言组①登录联通：tenant-id 头缺失登录被拒 / 错误密码登录业务码非 0 / 正确凭证登录成功
    - 断言组②隔离负向（核心）：**测试租户自建路径**（复审修正：种子租户 121/122 的管理员 admin110/aoteman 密码为不同 BCrypt 哈希、明文未知，**不可依赖种子凭证**）——租户 1 的 admin 登录（官方口径 admin/admin123，implement 相位实测确认）→ 调 `createTenant` 建测试租户 A/B（`TenantSaveReqVO` 自带 username/password 必填字段；`TenantServiceImpl.createTenant` 自动创建角色+管理员+BCrypt 密码落库，种子套餐 111 存在前置满足）→ 用自建凭证登录两租户，A 租户会话请求 B 租户用户详情 → 业务码非 0（CommonResult 形态，HTTP 恒 200——spec 场景验收口径）；A 租户用户列表仅含本租户用户
    - 手动执行（需活后端，不接 run_all 链——run_all 零后端依赖的既有设计不破坏）；输出红绿两态可复跑；幂等性注意：测试租户名固定，重复执行先清理或复用

## 数据模型

无（纯前端消费既有 59 表；零新表、零字段变更——spec 非目标"后端任何业务逻辑修改"）。

## 契约变更

无（SC-004 零新契约：typecheck/lint/build + `check:api --check` 断言全绿即验——契约黄金文件不动，前端类型经既有 gen:api 管线消费）。

## 风险与权衡

- **token localStorage XSS 边界**：OWASP 口径下非最优（最优 = 内存 + httpOnly cookie），但后端不发 cookie（spec"纯前端消费"假设，改后端违反边界）+ B 端内部管理台同域部署无第三方脚本 → 与芋道官方前端同款决策（成熟一致性优先）；CSP 加固登记后续待办。被否：token 纯内存方案（刷新即丢登录态，B 端不可接受；后端无 cookie 通道配 httpOnly）。
- **验证码推迟的安全边界**（2026-12-16 用户拍板）：001 本地开发无外网暴露；防暴力破解（芋道无内置锁定）本就是独立待办，与验证码同挂"管理台上线部署前"——推迟不产生缺口。**AJ-Captcha 协议结论存档防未来重提**：芋道验证码为滑块拼图（com.anji-plus:captcha:2.0.0），协议 = POST /captcha/get 返回 {token, secretKey, original/jigsaw 图片 base64}（anji ResponseModel 包装非 CommonResult、openapi.json 无 schema）→ 滑动坐标 AES-ECB 加密 → captchaVerification 提交；前端接入需手写滑块组件+加密依赖（crypto-js 已官方 deprecated，替代选 @noble/ciphers——支持 ECB、cure53 审计、NIST SP 800-38A 向量）。
- **MenuVO.path ↔ 路由映射实测**：种子菜单数据（T4 导入 59 表）path 与前端路由表的对齐在 implement 相位实测验证；失配由"未实现"占位页兜底（不 404）。
- **simple-list 匿名暴露启用租户名**：上游既有行为（@PermitAll+@TenantIgnore，permitall-audit 已判定），非本功能引入；单租户部署场景无实质暴露。
- **ProComponents beta 成熟度**：T8 已实测编译链可用；深色模式个别组件瑕疵走查时以 token 覆盖兜底。
- **被否方案**（防重提）：axios（fetch wrapper ~100 行零新依赖覆盖全部需求，芋道官方用 axios 属其 Vue 技术栈惯性）；vitest（001 无可单测纯逻辑——纯 UI+既有 API 消费，SC-002 脚本更贴验收形态）；TanStack Router（生态较新、react-router 为事实标准且官方模式成熟）；zustand/Redux 全局状态库（无跨页客户端状态需求——登录态/主题/语言均 Context+localStorage 可覆盖，YAGNI）。
- **与芋道官方前端的已知差异——静态路由注册表 vs 动态路由**：芋道官方前端把后端菜单动态转注册路由；本项目选**静态路由组件注册表 + 未映射 path 占位页**。理由：001 范围固定五管理面（非任意菜单即用）、静态表可类型检查可懒加载、动态注册的灵活性无消费场景（YAGNI）；002+ 营养业务页出现后若菜单管理成熟再评估切换。此为有意决策非遗漏，防后人误判。
- **盲区清单对齐**（pending-rules #8）：④会话续期维持"到期重登"（盲区暂缓项，业务码 401 只清态跳登录）；⑤401 全局拦截最小实现进本功能（API 层+路由守卫双线）；①②③⑥维持暂缓（遇相关模块再议）。
