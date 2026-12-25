# ADR 004：前端基座引入 yudao-ui-admin-vue3

日期：2026-12-25
状态：已接受

## 背景

ADR 002 决策 2（React+antd 6+ProComponents）运行 21 天后，用户于 2026-12-25 立下**决定性新约束：严格要求不使用自研代码，全部引入成熟规范的实现**（边界经确认：基础设施——布局/标签栏/keep-alive/主题/请求层——零自研；营养业务页基于基座自写，任何路线绕不开）。同日完成三线全量评估（`docs/research/frontend-base-migration-evaluation.md`，PR #126）与 T-E 双线 PoC（`docs/research/frontend-base-poc-report.md`，PR #128）。

**换轨正确性重审记录（2026-12-25，spec 评审门时用户发起）**：①当初 ADR 002 的反 Vue 论据打的是 ant-design-vue 库的冻结（4.2.6 两年无新版），对本决策选用的 Element Plus 不适用——翻案未推翻原证据，是换了证据的适用对象；②在四约束（本仓单仓/CJK 路径/多标签页一票项/基础设施零自研）下 ① 线为唯一可行线（②vben CJK 实证红须出仓、③antd-pro 一票项无成熟整件）——本决策是约束推导的结果而非偏好选择；③用户确认两前提成立（多标签页为硬需求、零自研为长期立场），换轨"正确"判定闭合；④三端影响停在论证层：桌面 Electron 壳决策全部不变（渲染层论证重开挂切片 3，FR-08-03 一致性不降级），小程序当前零影响（本就原生起步，Taro 同构顺路失效但 uni-app 成新同构候选、选项集不缩），三端公共资产（OpenAPI 契约/类型管线/server/token 值）不动；⑤证伪条件四条留 003/004 观测：pnpm 12 升级无解红、裁剪断链修复超 2 周、EP 在营养业务复杂表格/表单联动场景覆盖不足、上游 breaking 频率吞掉开箱收益。

## 决策

**引入 yudao-ui-admin-vue3（Vue3+Element Plus+vite，芋道官方主力前端）为前端基座，vendor 进本仓 web/，替换现有 React 前端（5,555 行弃用）。**

1. **选线 ①（yudao-vue3）的判定链**：
   - React 线出局：多标签页+keep-alive（用户硬需求）在 React 生态无成熟整件——alita 插件在 utoopack 构建链上配置失效（issue #11680 实锚）；react-activation 属 hack（StrictMode 不可用、2025-11 仍报 API 失效）；React 19.2 `<Activity>` 为官方原语但需自组装 200-400 行+社区已归档 6 类静默陷阱——三者均过不了"零自研"闸门。
   - ② 线（yudao-vben）出局：其 UI 库自身不过成熟标准（ant-design-vue 4.2.6 冻结两年/antdv-next 1.x 年轻库两难无解）；PoC 实证 CJK 红（本仓中文路径 dev 挂死+subst 双形态绕行均败——须前端工程出仓 ASCII 路径，破坏单仓治理）。
   - ① 线 PoC 五项全绿：CJK 路径直接可用（可留本仓单仓结构）、admin 登录对接我方 DB（856 菜单元素）、设置面板（5 布局+主题+深浅+水印实效——证伪评估报告"水印无实现"论断）、keep-alive 表单保活 PRESERVED。
2. **引入形态**：vendor 进本仓 web/（git rm 旧 React 代码后拷入基座），`web/UPSTREAM.md` 溯源（同 server/ vendored 先例，ADR 001 subtree 通道除外——直接快照+登记）。
3. **pnpm 版本**：基座钉 10.28.0，本仓现钉 12.29.0——**升基座到 12.x**（用户拍板，全仓版本唯一）；验收=install+dev+build 三绿，红则回报重拍不静默降级。
4. **业务模块裁剪**：保留 system/infra/home/login/profile 等骨架，裁 18 业务模块（ai/bpm/crm/erp/fms/hrm/im/iot/mall/member/mes/mp/oa/pay/pms/report/wms）及 api 侧同名目录+依赖反查——官方无裁剪指引，如实登记（引用链反查+ts:check 兜底）。
5. **业务页落位**：`src/views/nutrition/`（profile/tags/measurement/survey/food-composition）+ 后端菜单驱动（system_menu 表插数据）；字段建模挂 [fact:data-source] 闸门（归 004-营养口径底座 spec，本次顺延）。

## 后果

- **正面**：基础设施全部开箱（布局/标签/keep-alive/主题/请求层含 tenant-id 注入+token 无感刷新）；与 vendored 芋道后端零适配血缘（PoC 实证）；成熟主力线（用户量最大、坑被踩平）；CJK 兼容保单仓治理结构。
- **①资产清零**：web/src React 5,555 行+001（13 任务）+002（11 任务）两轮验收转历史参考；PR #125（ProLayout 迁移）close 不合并（分支留档）——唯一 salvage 为 a11y 菜单键盘可达设计意图（EP Menu 自带，大概率无需移植）。
- **②AI 语料减弱**：ADR 002 决策 2 的"React 语料第一"动因失效（单人+AI 生成质量下降为持续成本）；部分对冲：芋道文档/视频+EP 全中文文档语料极厚，基座成熟使需生成代码量大幅下降。
- **③vendor 追踪税**：芋道月度发版对照（v2026.11 同步底座 vue-element-plus-admin v3.1.0 为近期先例）、上游 breaking（底座 v3.0 重构）需跟进——与既有芋道上游 advisory watch 长期循环待办同模式。
- **④Taro 同构论据失效**（ADR 002 决策 7 末段）：Taro 与 React 前端同构的"顺路"优势消失（Taro 框架本身仍可用，宿主 Web 技术栈无关）；open-facts `mini-program-multi-platform` 行不动（状态 open、触发条件未达）。
- **⑤治理联动 15 文件**（specs/003-frontend-base spec 承载，本 ADR 只锚决策）：ADR 002 增补、constitution Tech Stack、CI frontend job、frontend-web.md 全文重写、DESIGN.md 机制段（token 值平移：002 本就抄 antd 默认值，#1677FF 与 EP 主色一致）、CODEBUDDY §2/§3、scan_hex_colors（`.vue`+EP 白名单）、pending-rules 三条销项/改写。
- **⑥基座 env 安全**：yudao-vue3 `.env` 含 AES 密钥样例/默认租户——入库前模板化 `.env.example`（安全红线，ADR 003 提交内容纪律）。
- **⑦Electron 论证重开**（ADR 002 决策 4）：渲染层 React 前提失效，Electron 渲染层换 Vue 的论证留切片 3 重开（Electron 对 Vue 同为一等支持）。

## 与 ADR 002 的关系

本 ADR 为 ADR 002 决策 2 的**翻案**：触发器=用户新约束（零自研）非原决策证据失效；ADR 002 后果⑥存档的"Vue3+Element Plus 方案证据链"本次直接取用；其余决策（后端/数据库/契约/部署/工程结构/同步引擎）不受影响。
