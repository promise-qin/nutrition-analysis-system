# ADR 002：技术栈选型

日期：2026-12-04
状态：已接受（**决策 2 已被 ADR 004 翻案**——2026-12-25 用户立"基础设施零自研"约束后换 yudao-ui-admin-vue3 基座，见 `docs/decisions/004-frontend-base-vue3.md`；其余决策不变）

## 背景

切片 0（口径底座）前置决策。基于**十二轮网络调研**（三端架构备料/大厂桌面端/同类健康 SaaS/开源基座/Electron-Tauri 更新机制/后端语言集成能力/基座生态三语言对比/适配层问题/语言与组件选型/芋道生态事实/AntD 双版本 API 实查/Java+React 组合验证）与多轮用户拍板。用户对证据链做过三次事实核查（TS 生态表述口径、Vue-React 对比、AntD 双版本现状），本 ADR 的依据按【硬事实】（统计/官方文档/实证案例）与【分析判断】分层标注。

**完整决策链**（记录两次方向反转，防未来翻案丢失上下文）：

1. **TS 全栈推荐期**（前五轮调研）：NestJS+React+Drizzle+antd+PostgreSQL RLS。依据：单人+AI 团队约束、前后端类型贯通（改字段编译期报错）、Node 后端使用率 49.1%（SO 2025）、NestJS 企业采用与 2030+ 维护承诺。
2. **第一次反转（用户拍板）**：用户看到 Java（芋道/JeecgBoot）/ABP/TS 三生态基座多租户开箱对比后选择**芋道 Java 基座+MySQL**——动机：多租户/组织/角色/菜单/代码生成器开箱省 2-4 周自建工作量+国内生态最厚。显式接受代价：双语言栈（TS 前端+Java 后端）、类型贯通丧失、NestJS/Drizzle 拍板作废。
3. **第二次反转（用户终选）**：前端经 Vue3 随芋道初选后，用户追问 AntD 组件成熟度——API 实查（2026-12-04）揭示 ant-design-vue 官方主线停在 4.2.6（2024-11，两年无新版，单一维护者 PR 冻结），AntD 设计体系仅在 React 官方线存活（antd 6.7.2 周均发版+官方 ProComponents）。用户终选 **React+antd 6**，接受芋道前端资产（Vue 管理屏+生成器 Vue 产出）作废、管理屏 React 重建 1-2 周的代价。
4. **组合验证（终轮调研）**：Java+React 为全球企业标准组合（Amazon Presto 实证/京东商家后台公开案例/SpringBlade 官方双前端基座），六大已知问题（类型漂移/CORS/认证/monorepo 编排/协作/部署顺序）均有成熟解法与社区证据——组合成立。

## 决策

1. **后端：芋道 RuoYi-Vue-Pro（Java，MIT）二开+MySQL**
   【硬事实】多租户（租户套餐/菜单权限）、RBAC+数据权限、组织架构、代码生成器（一键生成 Java Controller/Service/Mapper/DO/VO+SQL+接口文档+单测）、工作流（Flowable）开箱；Gitee 11 万+ star、GitHub 40.6k；"不会有商业版"官方声明；MIT 可商用。
   代价：二开黑盒代码需审读；tenant_id 应用层隔离为软隔离（见后果③）；MyBatis-Plus 生态绑定 MySQL（换库成本高）。

2. **前端：React + antd 6 + ProComponents + Vite（SPA）**
   【硬事实】antd 6.7.2 官方周均发版（React 蚂蚁官方线）；官方 ProComponents（ProTable/ProForm，周下载 19.5 万，持续迭代）；React 语料第一（SO 44.7%；npm 周下载约 2500 万）——单人+AI 场景生成质量与审读效率最优。
   【分析判断】B 端无 SEO 场景 Vite SPA 优于 Next.js（SSR/缓存复杂度为纯负担，App Router 缓存事故有实证）。
   代价：antd 6 较新，ProComponents 需 beta 3.1.14+（版本链锁定纪律）；antd 基础表格万行卡死（与 Vue 系同样）——密集表格场景用 vxe-table/虚拟滚动方案预案；管理屏（租户/角色/菜单）在 React 重建约 1-2 周。

3. **组合参照：SpringBlade Sword**（Java+React 官方双前端，~7k star，Apache-2.0）——国内唯一 Java 后端+官方 React 前端成套开源，作芋道+React 组合的架构参照物。

4. **桌面壳：Electron**（渲染层 React）
   【硬事实】形态最像的大厂桌面端（Notion/Linear/VS Code/Slack）全在 Electron；electron-updater 差分更新（150MB 包业务变更增量 2-8MB）+灰度（stagingPercentage）+私有 feed（generic provider+境内 Nginx/S3）；electron-vite 脚手架对 React 一等支持。
   代价：安装包 ≥100MB、内存基线高（B 端专业软件可接受）；8 周版本跑步机（纪律：至少隔一版升级，16 周内）；Chromium 安全补丁节奏自担。安全基线：contextIsolation+sandbox+preload 白名单（Figma/Slack 模式）。

5. **数据库：MySQL（随芋道原生）**
   用户拍板。隔离=芋道应用层 tenant_id（软隔离）。**风险与缓解纪律见后果③（健康数据场景强制配套）**。

6. **API 契约：构建期 OpenAPI spec 落盘 → openapi-typescript 生成前端类型 → CI 强制同步**
   【硬事实】双语言栈类型断裂的工业解法（Nx 官方 2026-11 范例）；芋道自带 springdoc/Swagger。
   工程纪律：spec 构建期落盘（不依赖服务启动）；前端类型生成产物 gitignore、接到 build/typecheck 的 dependsOn；PR diff spec 拦破坏性变更。**三大已知坑预防**：date-time 生成类型横跳（统一 `DateTime=string`+API 层单点 zod 解析）；Java record 字段默认全 optional（springdoc 配置强制 required）；`@JsonProperty` 改名与字段名不一致（代码规范禁用改名注解，序列化名=字段名）。

7. **微信小程序：原生 + 双端可移植设计约束**（2026-12-04 双端补录）
   原生微信起步（扫码查看报告 1-2 页功能面）。**双端可移植约束**：平台 API（登录/订阅消息/存储/分享）抽 adapter 层，业务代码不写平台判断；账号体系与报告查询接口双端共用（后端 OpenAPI 契约承载），前端仅为渲染壳——参照美年"健康小美"双端模式（双端同一账号/后端，前端只做登录授权差异）。
   【硬事实】微信/支付宝小程序月活 9.73 亿/6.44 亿（QuestMobile 2026-03）；双端原生 DSL/API 差异真实（wx./my. 命名空间、WXS/SJS 不兼容、登录链路重设计约 2 周）；Taro 为 React 语法且正式支持支付宝端（框架成熟度：通用代码约 78%+条件编译 15%）。
   【分析判断】我们功能面仅 1-2 页，将来移植重写成本小；Taro 与已定 React 前端同构，为未来切换的顺路选项。
   **支付宝端暂不实施**（用户 2026-12-04 拍板）：触发条件=支付宝端需求量大或小程序功能丰富时，重新讨论架构选择（含是否迁 Taro）。合规事实预录：支付宝"医疗服务平台"类目为邀约制、平台型主体需《增值电信业务许可证》，与微信"就医服务-合作医院协议"路径不同（PRD §7-5 商业模式待决项联动评估）。
   医疗类目资质/独立同意/鉴权方案为微信端前置条件（PRD §7-2 待决）。

8. **部署：境内云 + Docker Compose 起步**（MySQL+Redis；Nginx 同域反代使 CORS 退出架构）。随租户增长演进。镜像 tag 用 git hash；index.html no-cache+资源长缓存 hash；发布顺序：后端兼容先行→前端后上。

9. **工程结构：芋道 Maven 原生工程 + 前端 pnpm 独立工程，OpenAPI 串联**
   【硬事实】Turborepo 只认 JS/TS 不编排 JVM（有团队为此写 ADR 否决）；Nx @nx/gradle 仅支持 Gradle（芋道为 Maven）。
   双工程并存起步，契约同步靠 spec 文件+CI 兜底，不强求统一编排。CI Runner 需同时有 JDK 与 Node。

10. **同步引擎：自研简化版**（细节留 000-scaffolding spec）
    桌面离线全功能=本地库权威副本；字段级 LWW（服务端时间戳/HLC）+唯一性语义服务端权威+医疗高价值数据冲突入表人工裁决（永不静默丢写）；软删除墓碑；桌面 SQLite（WAL）+Web 端方案待 spec。
    被否选项【硬事实】：PowerSync（服务端 FSL 非 OSI 开源）；ElectricSQL（2026-08 并入 Databricks，供应商锁定实证）；整体 CRDT（给 CRUD 系统上 Yjs 的反模式有业界实证）。

## 后果

- **正面**：开箱多租户/RBAC/代码生成省 2-4 周自建；React+antd 官方线持续演进+AI 语料最优；组合有 Amazon/京东/SpringBlade 实证参照；Electron 差分更新补境内网络短板；全部核心依赖 MIT/Apache-2.0 友好。
- **①双语言栈三件套**：类型断裂（OpenAPI CI 纪律缓解，非消除——忘同步仍会静默漂移，纪律是唯一防线）；审读面翻倍（AI 生成 Java+TS 代码都需你判断对错）；工具链双份（两套构建/测试/依赖安全更新）。
- **②类型同步三大坑**（date-time/record required/JsonProperty）——预防措施已入决策 6，000-scaffolding 落地为 CI 断言。
- **③MySQL 软隔离（本方案最大技术风险）**：芋道 tenant_id 为应用层注入，无数据库级强制——漏过滤=跨租户数据泄露，健康数据（GB/T 45574/个保法敏感信息）场景不可仅靠代码自律。**五条缓解纪律**：关联查询与原生 SQL 强制审查（tenant_id 拦截器不覆盖原生 SQL）；Redis 缓存 key 强制租户前缀；CI 跨租户越权负向测试（读 0 行/写报错）；芋道已知越权案例（Token 缓存/关联查询）逐项核对修复；未来大客户/强合规需求时评估迁 PostgreSQL+RLS（芋道官方支持 PG）。
- **④芋道价值收缩**：Vue 前端资产（管理屏/生成器 Vue 产出）作废，Java 后端产出保留；管理屏 React 重建 1-2 周成本。（**2026-12-25 翻案注**：本项已被 ADR 004 反转——Vue 前端资产重新启用，React 重建的 5,555 行+001/002 验收资产转为历史参考）
- **⑤适配层风险**（体成分 C# 程序/HIS 未来集成）：独立进程五类问题（运维单元/事务边界断裂需 Saga+对账/可观测断链/语言栈分裂/翻译漂移需 schema 校验）；"适配器业务逻辑爬入"为头号反模式。HIS 集成走"先代码后引擎"（Mirth 4.6 起闭源，初期接口少不划算）。
- **⑥回退路径存档**：TS 全栈方案（NestJS+Drizzle+PG RLS）与 Vue3+Element Plus 方案均存档于本 ADR 决策链——未来翻案（如 Java 维护成本失控/招聘变化）可直接取用完整证据重开。
- **待办**：体成分程序厂商接口形态确认（API/SDK/库/OEM，"界面控制"可行性取决于厂商开放度）；端级规则正文填充（**frontend-web 已随 T15 落地——2026-12-14**；desktop/mobile 挂切片 3——2026-12-08 壳取舍拍板）+PreToolUse 危险命令拦截与 Stop 代码维度扩展（**2026-12-09 审计口径修正**：生产级 hook 已在跑，"hooks 实装"原表述过时作废，见 pending-rules #6；挂首个业务代码相位）；000-scaffolding spec 细化 monorepo 结构/API 形态（tRPC 已不适用，REST+OpenAPI 定案；**三件套已定案——双工程+/admin-api+/app-api，PR #19/#22/#25；implement 已收口——19/19 全部完成（2026-12-14 PR #56），命令回填见 CODEBUDDY §3，状态行见 specs/README.md**）——同步引擎细节已推迟至切片 3 spec（000 spec FR-008 仅留占位，2026-12-08 拍板补注）。
