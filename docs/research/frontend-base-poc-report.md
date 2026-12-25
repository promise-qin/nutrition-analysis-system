# 前端基座 T-E 双线 PoC 报告

> **last_reviewed: 2026-12-25**（PoC 实录报告；选线拍板的实证输入，与 frontend-base-migration-evaluation.md 配套）
> 性质：PoC 走查实录（每项绿/红判定+证据）。环境：本机 Windows 11 / node v24.16 / pnpm 12.29（② 线工程内钉 11.16）；后端为本仓 server（48080，local profile，MySQL 13306/Redis 16379）。

## 0. 执行环境与基线

- ① 线：`D:\poc\yudao-vue3`（HEAD bb3c258）+ CJK 拷贝 `D:\膳食营养分析系统\temp\poc-vue3-cjk`
- ② 线：`D:\poc\yudao-vben-gitee`（HEAD 41978e1d，apps/web-antd）+ CJK 拷贝 `temp\poc-vben-cjk`
- 后端：`cd server && mvn spring-boot:run -pl yudao-server -Dspring-boot.run.profiles=local`（15.2s 启动，health UP；MySQL/Redis 容器双 healthy）
- 走查工具：playwright-cli（当日 daemon 高频掉线，验证均以"open+单链 run-code"捆绑完成）

## 1. ① 线 yudao-vue3：五项全绿

| 项 | 判定 | 证据 |
|---|---|---|
| CJK 路径 | **绿** | CJK 目录 install（3m55s store 共享）→ dev 起服（80 端口）→ 首页 HTML+`/src/main.ts` 200——vben FAQ 的 CJK 警告在 vue3+EP 线不成立 |
| 登录对接 | **绿** | admin/admin123 → token 入 localStorage → 跳 `/index` → 动态菜单 856 元素（系统管理/基础设施/支付/报表/工作流/会员/MALL/CRM/ERP/WMS/MES/OA/HRM 全量对接我方 DB） |
| 设置面板 | **绿** | `button.v-setting` 开抽屉：**5 种布局**（垂直/双列/水平/侧边导航/混合）+系统/头部/菜单三主题+界面显示全开关（19 输入项） |
| keep-alive | **绿** | 用户页搜索表单填 `POC_MARKER` → 切首页标签 → 切回用户标签 → **inputValue 仍为 POC_MARKER**（状态保留实证） |
| 水印 | **绿（证伪评估报告）** | 设置面板水印输入 `POC水印` → DOM 出现 `id=Symbol(watermark-dom)` 节点且 `hasBg=true`（canvas 背景真渲染）。评估报告"①线水印无实现"论断**不成立**：`src/hooks/web/useWatermark.ts` 存在且被设置面板调用（默认关——water 空字符串） |

附：system 五页走查 user/role 渲染 `el-table`，menu/dept/tenant 页面组件在 `src/views/system/` 齐全（menu 页"菜单管理"表单实测渲染；首次走查未显示属等待不足）。租户下拉组件（tenant-visit）需 `hasTenantVisitPermission` 权限条件渲染，功能在但默认 admin 不显——登记为"存在但未走查到"。

## 2. ② 线 yudao-vben（web-antd）：CJK 红，功能面绿

### CJK 路径专项：**红（subst 绕行双形态亦红）**

| 实验 | 结果 |
|---|---|
| CJK 目录 dev 启动 | **挂死**：5666 端口 LISTENING 但首页请求 60s 超时无响应（vben FAQ 警告实锤） |
| ASCII 路径对照（D:\poc） | **正常**：200 + HTML 完整（5.2s 首响应）——功能本身无问题，纯路径问题 |
| subst 形态 A（映射到 monorepo 根） | **失败**：`NoPkgJsonFound: No package.json could be found upwards from directory X:\`——@manypkg/find-root 不识别 subst 虚拟盘符根 |
| subst 形态 B（映射 apps/ 子目录） | **失败**：`Cannot find package '@vben/vite-config'`——依赖按真实 CJK 路径安装（file: 协议），盘符混用致模块解析断链 |
| pnpm 版本插曲 | corepack 12.29 vs 工程钉 11.16 需 `npx pnpm@11.16.0` 直调（可解，非阻塞） |

**缓解结论【判断】**：② 线若被选中，前端工程须整体置于 ASCII 路径（如 `D:\projects\web\`），与本仓（CJK 路径）分离部署；后端 server 留 CJK 路径无碍（Java 无此问题，本会话实证）。这对"单仓 monorepo（web 与 server 同仓）"的现有工程结构构成实质约束：**走 ② 线需接受前端工程出仓或整体迁仓**。

### 功能面（ASCII 基线）：全绿

| 项 | 判定 | 证据 |
|---|---|---|
| 登录对接 | **绿** | admin/admin123 → 跳 `/dashboard/workspace` → 全菜单渲染（同我方 DB 动态菜单） |
| 标签栏 | **绿** | `vben-tabs-content tabs-chrome`（chrome 风格）；workspace affix 标签+用户标签 `data-active-tab="/system/user"` 共存（children 1→2 增长实证） |
| keep-alive | **绿** | 用户页表单填 `POC_KEEP` → 真实点击 workspace 标签（URL 切走）→ 真实点击用户标签切回 → **PRESERVED** |
| 设置面板 | **绿** | header Settings 按钮开"偏好设置"抽屉：外观布局（4 布局）/主题（浅/深/跟随系统/深侧/深顶）/内置主题 12 色/圆角/字体实时预览/色弱/灰色/复制偏好/清空退出 |
| 水印 | **绿（源码三锚，浏览器未复现开抽屉后开关）** | `@core/preferences/config.ts:34-35`（watermark:false 默认）+ `general.vue:84-91`（开关+内容输入 UI）+ `basic.vue:233-243`（watch 集成，enable 即 createWatermark）——三重源码锚闭合；走查时抽屉第二次未复现打开（playwright daemon 掉线），如实标"UI 实操未复现、源码链完整" |

## 3. 一票项对比结论

两线的多标签页+keep-alive **均实测通过**（表单状态跨标签保留，双线同判 PRESERVED）。评估报告的"①②开箱"判定被 PoC 证实。

**CJK 维度分岔**（PoC 新增关键事实）：① 线在本仓 CJK 路径直接可用；② 线必须 ASCII 路径部署（subst 不可绕）。这使"② 线=AntD 视觉"的代价新增一条：**前端工程与本仓分离**。

## 4. 遗留与清理

- 后端 server 与 ② 线 dev（5666）随 PoC 结束停机；MySQL/Redis 容器保持（原即运行态）
- vben install 副作用：lefthook 在本仓根写 `lefthook.yml`（需删除）；`temp/poc-vue3-cjk`、`temp/poc-vben-cjk` 收尾删除（temp/ 纪律）
- playwright daemon 当日高频掉线（约 10+ 次）——已按"open+单链"模式完成全部断言，无影响结论

## 5. Left undone / Decisions for you

**Left undone**：
- ②b antdv-next 变体 PoC 未做（评估报告既定候选，CJK 结论大概率同 ②——同为 vben monorepo）
- ③ 线 antd-pro 未 PoC（评估报告已钉死其一票项无成熟整件，无必要）

**Decisions for you**：
- **选线拍板**（核心）：① 线全绿含 CJK 兼容（可留本仓）；② 线功能全绿但 CJK 红（须 ASCII 路径出仓部署）+ AntD 视觉 + antdv 4.2.6 冻结/antdv-next 年轻两难。①的EP 视觉 vs ②的 AntD 视觉是剩余的主观权衡轴
- 若选 ②：接受前端工程出仓（治仓结构变更）或整体迁仓；antdv vs antdv-next 变体拍板
- PR #125 处置（pending-rules 已登记）：维持 React → 复审合并；走 ①/② → close 留档
