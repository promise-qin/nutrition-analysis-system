---
name: 营养分析系统设计系统
description: 膳食营养分析系统 B 端专业界面设计系统——低饱和医疗蓝方向、antd 默认尺寸基线、antd 6 原生 token 体系
colors:
  primary: '#1677FF'
  success: '#52C41A'
  warning: '#FAAD14'
  error: '#FF4D4F'
  info: '#1677FF'
  surface: '#FFFFFF'
  surface-container: '#FAFAFA'
  surface-layout: '#F5F5F5'
  on-surface: '#1F1F1F'
  on-surface-variant: '#595959'
  on-surface-disabled: '#BFBFBF'
  outline: '#D9D9D9'
  outline-variant: '#F0F0F0'
  brand-deep: '#1E4680'
typography:
  body-md:
    fontFamily: "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif"
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif"
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 20px
  title-lg:
    fontFamily: "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif"
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  code:
    fontFamily: "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace"
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
rounded:
  sm: 4px
  md: 4px
  DEFAULT: 6px
  lg: 8px
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
# 状态徽章条目为 token 引用声明（成功/错误白字对比 2.27/3.27:1 低于 AA——实际渲染遵循
# antd Badge/Tag 语义色浅底档 colorSuccessBg/colorErrorBg+深字，非满饱和底白字；warning 已深字）。
# 设计意图见正文 Colors 节语义色使用规则。
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '#FFFFFF'
    typography: '{typography.body-md}'
    rounded: '{rounded.DEFAULT}'
    height: 32px
    padding: 0 15px
  button-primary-hover:
    backgroundColor: '#4096FF'
  button-primary-active:
    backgroundColor: '#0958D9'
  button-default:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    typography: '{typography.body-md}'
    rounded: '{rounded.DEFAULT}'
    height: 32px
    padding: 0 15px
  input-field:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    typography: '{typography.body-md}'
    rounded: '{rounded.DEFAULT}'
    height: 32px
    padding: 4px 11px
  card:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    rounded: '{rounded.lg}'
  badge-status-success:
    backgroundColor: '{colors.success}'
    textColor: '#FFFFFF'
    rounded: '{rounded.DEFAULT}'
  badge-status-warning:
    backgroundColor: '{colors.warning}'
    textColor: '#1F1F1F'
    rounded: '{rounded.DEFAULT}'
  badge-status-error:
    backgroundColor: '{colors.error}'
    textColor: '#FFFFFF'
    rounded: '{rounded.DEFAULT}'
  text-disabled:
    textColor: '{colors.on-surface-disabled}'
  # 002 T009 v8 形态（2026-12-23 PR #118 复审 P2-3 修正：拆画布/白卡两条目，
  # 消 brand-wash 悬空引用——原条目将两元素属性混录一身）
  login-canvas:
    background: '整页连续浅色画布：斜角色带（rgba(primary,0.06) 级低透明度三段）+ 左上柔光源 + 52px 网格纹理渐隐 + 颗粒收尾（实现锚 web/src/theme/global.css .login-canvas 四类规则）'
    note: '装饰层 fixed+pointer-events:none，不随主题翻转（登录页锁浅色）'
  login-card:
    backgroundColor: '{colors.surface}'
    borderColor: 'rgba(primary-alpha, 0.14) 级浅蓝描边（实现锚 global.css rgba(22,119,255,0.14) 同族）'
    textColor: '{colors.on-surface}'
    shadow: 'rgba(50,50,93,0.25) 0px 30px 45px -30px, rgba(0,0,0,0.1) 0px 18px 36px -18px（Stripe 蓝调双层阴影——品牌引入色，调色决策联动项）'
  text-info:
    textColor: '{colors.info}'
  page-container:
    backgroundColor: '{colors.surface-layout}'
    padding: '{spacing.lg}'
---

# Design System: 膳食营养分析系统（B 端专业界面）

## Overview

本系统服务四类专业机构（医院临床营养、营养咨询、学校企业食堂、健身减脂）的营养师与管理员。视觉气质：**专业、严谨、可信的临床工具感**——低饱和医疗蓝方向、antd 原生默认尺寸基线（2026-12-21 用户修正：原"高密度 B 端取向"作废，默认优先、密度调整待实际使用反馈）、flat-first 层级哲学。

设计价值观（约束每个决策）：

- **可复现性优先**：本系统是数据口径版本化的专业工具，界面不得暗示"随手改的值"——状态与数据展示永远确定性呈现。
- **密度归用户实测裁决**：视觉基线=antd 默认尺寸体系（14px/32px/4px 网格），不预设密度覆写；调密方向（恢复高密度纪律或启用 compact 含字号缩减）均待用户实际使用反馈后拍板——不降低对比度是唯一不变的底线（FR-004 修正版）。
- **红色只留给真正危及生命的值**：过敏原强制拦截与危急值用红，营养素超限/短缺提示默认橙黄警示档（临床警示脱敏防护）。
- **颜色不是唯一语义载体**：任何状态展示以色+形+文字三通道并行（WCAG 1.4.1）。

**色彩策略（known issue，2026-12-21 拍板"先搭后调"）**：当前 primary 沿用 antd 默认 #1677FF（白字对比度 4.10:1，低于 WCAG AA 4.5:1——antd 官方 design.md 自认的默认缺陷）。体系搭建期保留默认值，调色为后续独立决策（token 单点 `web/src/theme/tokens.ts` colorPrimary 一行切换；已验证可达标候选 A1 #275BA5 / A2 #2361B8 / A3 #206AC5 留档 specs/002-ui-design/research.md）。

## Colors

调色板从单一 primary 品牌种子 + 四语义状态种子 + 中性三层表面构成。种子经 antd 算法自动派生 hover/active/背景梯度——改种子即整板联动（消费通道：`theme.useToken()`）。

- **Primary（#1677FF）**：主操作按钮、链接、焦点环、选中导航、active 标签。每屏唯一最重要动作用 primary，同表面禁止双 primary 按钮。
- **语义色**：success #52C41A（绿=正常，医疗惯例）/ warning #FAAD14（黄=注意——营养超限/短缺默认档）/ error #FF4D4F（红=危急——仅过敏原强制拦截与危急值，见 Overview 红色纪律）/ info 同 primary。
- **中性三层表面**：surface-layout #F5F5F5（页面底）→ surface-container #FAFAFA（内嵌容器）→ surface #FFFFFF（卡片/表格/表单）。浮层（modal/dropdown）经阴影区分不换色。
- **brand-deep（#1E4680）**：预留深一档品牌蓝（现行登录页 v8 形态未消费——一体画布浅色方案拍板后该色暂无落点，留作深色品牌区变体备用）。**满饱和 primary 不作大面背景**。
- **预设色板**（purple/cyan/magenta 等 antd presets）：仅预留给标签/图表/分类可视化，绝不用于交互主 affordance。
- **图表配色**：从蓝系梯度派生，不引入营养绿辅助色（用户拍板纯蓝体系，FR-003）。

## Typography

**系统字体栈哲学**（GitHub Primer 同款："系统的声音就是操作系统的声音"）：零 webfont 加载（完整中文字体 2.14MB 实测不成立），栈内按平台取最优。

- 字体族：`system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif`
- 基准字号 14px（body-md）；辅助 12px（body-sm）——antd 默认档位即基线，**无自定义字号下限**（compactAlgorithm 若启用其辅助档 10px 随之生效，2026-12-21 用户解禁字号缩减；当前未启用，密度决策待实测）
- 字重仅两档：400 正文 / 600 标题与选中（单栈双字重纪律）
- **数值一律 tabular-nums 等宽**（营养数据 0.9 与 6.9 不可混淆——全局 CSS 一条规则落位）：`font-variant-numeric: tabular-nums`
- code 档（SFMono/Consolas 单声部）用于编码/单位/代码类内容点缀

## Layout

- **4px 网格**：所有 gap/inset/gutter 吸附 spacing 尺度（4/8/16/24/32），禁 magic number。
- **密度通道**：antd 默认（不设全局 size 覆写，ProTable 默认 middle）；个别功能位显式 size="small"（如顶栏图标按钮）属局部选择非全局纪律——密度方向的批量调整待用户实测后拍板（FR-004 修正版）。
- **页面骨架**：Sider（可折叠+持久化）+ Header + Content（PageContainer：统一页边距+面包屑+页头）。响应式仅作用于内容区（900~2560px 弹性），侧栏/顶栏只做折叠状态切换不参与宽度响应。
- **栅格**：antd 24 列体系+原生断点（xs<576…xxxl≥1920），不自造断点表。
- **表格**：关键列固定+次要列横向滚动；行高=antd 默认（无 size 覆写，FR-004 修正版基线）。
- **手机端前瞻（约束未来 FR-08-04 实施）**：不横滚/字号 14-16px 保底/触控热区 ≥44px/导航 Drawer 真隐藏/多列表格转卡片或关键列固定/双栏表单转单栏。

## Elevation & Depth

antd flat-first 沿用：边框与明度差承载层级，阴影仅用于真浮层（modal/dropdown/popover）。动效纪律（摘要，全文见 spec FR-018）：

- 时长四档：即时反馈 50-100ms / 微交互 100-200ms / 状态切换 200-300ms / 布局过渡 300-500ms（UI 上限 300ms）
- 只动 transform/opacity；禁 `transition: all`/linear/bounce；日频 100+ 操作零动画
- `prefers-reduced-motion` 强制尊重（装饰动效移除、功能状态保留）
- 检验句："这个动效回答了什么状态变化、用户为什么需要看见？"答不出即删。

## Shapes

- 默认圆角 6px（控件：button/input/select）；表面 8px（card/modal/drawer）；标签小件 4px（tag/tooltip）；full 仅圆形头像/badge/圆点。
- 相邻元素圆角不混档（8px 卡片内不放 16px 按钮）。

## Components

- **页面范式**：ProTable（默认尺寸列表+筛选——001 已定型，五页均未设 size）+ ModalForm（创建/编辑弹窗）+ PageContainer（页面容器+面包屑+页头）——002 全系统一。
- **顶栏（Header，2026-12-23 成熟范式定案；2026-12-25 布局壳迁移 ProLayout 后由官方壳承载）**：PR #123 资产全部平移至 ProLayout 官方插槽——品牌区（渐变方标 30px[login v8 同源十字标]+系统名 14px/600+英文名 10px/uppercase/0.14em）→ `headerTitleRender`；右侧独立小按钮（全屏[原生 Fullscreen API 双态图标]/语言/主题）+用户菜单最右（vben 垫底原则）→ `actionsRender`；用户区=Avatar+昵称 pill（hover 态 rgba、.user-pill）→popupRender 身份卡（36px 头像+昵称+角色副行）+菜单（个人中心/偏好设置+divider+登出 danger 尾部——ant-design-pro 官方 AvatarDropdown 结构）；antd 6 API 纪律：popupRender（非废弃 dropdownRender）/styles.root（非废弃 overlayStyle）/Avatar 数字 size。
- **布局壳（2026-12-25 迁移定案）**：ProLayout（pro-components v3 官方成品）承载全部壳职责——Sider 折叠（localStorage 持久化沿用）/移动端汉堡菜单（手写壳时代无）/水印（waterMarkProps 官方通道，内容=用户名）/色弱（ProLayout 全局滤镜）。002 T006b 全浅色基线经 LayoutToken 语义桥接保持（header.colorBgHeader=colorBgContainer 系，防官方默认深色顶栏回退）。外观自定义=官方 SettingDrawer 全项开放（用户拍板 2026-12-25 芋道式）：layout side/top/mix、contentWidth、fixedHeader、fixSiderbar、colorPrimary（色板=A0/A1/A2/A3 候选集+官方色板，经 appearance store→ConfigProvider seed）、colorWeak、navTheme（桥接 theme store 三态）；持久化 localStorage 'appearance'。
- **按钮**：每表面唯一 primary；destructive 操作 danger 型+行级确认弹窗（`App.useApp().modal.confirm` 通道——静态方法不消费主题 context 的坑已规避）。
- **四态齐备（每页面）**：首次空态（教学+主操作按钮）≠筛选空态（"清除筛选"入口）；错误态按 GOV.UK 三件套（页顶汇总可跳转+字段红边框+动词开头文案+永不清空已填内容）+重试；加载态骨架屏（形态已知）+10-15s 超时转错误。
- **状态三重编码**：依从性分档/超限提示/风险等级一律色+形+文字三通道（badge 色档+图标+文字标签）。
- **水印与脱敏（敏感页强制，前瞻）**：患者详情/报告页斜向动态水印（操作者工号+姓名+时间戳）；列表脱敏（姓名保姓氏、手机号前3后4）。

## Do's and Don'ts

- **Do**：色值一律 `theme.useToken()` 消费（自定义样式禁直接引 `var(--ant-*)`——作用域坑）；每屏唯一 primary 按钮；数值 tabular-nums；错误消息动词开头说明怎么改、不指责用户。
- **Do（2026-12-23 顶栏溢出事故纪律）**：antd `Layout.Header` 子树内自绘文本节点（div/span/图标）**必须显式设 `lineHeight`**——antd Header 样式 `lineHeight: unit(headerHeight)`（56px）按计算值被子元素继承，未显式截断的文本行盒恒为 56px：单行侥幸居中（假安全），双行即 112px 溢出头高（实测：品牌名行盒 top=-28）。弹层门户（body 挂载）不受影响但建议同纪律防迁移。走查断言必须含**几何验证**（文本行盒边界 vs 容器边界），"textContent 在场"不证明排版对。
- **Don't**：硬编码 hex 色值（除令牌定义文件，checks 扫描断言）；红色用于非危急场景；同一概念两种措辞；图标自绘（用 @ant-design/icons，24 网格+1.5-2px 描边+线/充两态）；满饱和 primary 作大面背景；动 transform/opacity 之外的属性。
- **Don't**：为预设色板（blue-lime）铸造新 accent 色用于一次性界面。

## Responsive

- 桌面弹性层（本设计系统验收口径）：900~2560px 内容区弹性；Sider/Header 不参与宽度响应；≥1280px 标准窗口无横向滚动；1280~1920 拉伸走查；浏览器缩放 200% 文字可读（WCAG 1.4.4）。
- 手机层（前瞻约束，FR-08-04 逐页实施时验收）：见 Layout 节四硬规则。
- 容器查询管组件内部 / 媒体查询管页面骨架（分工纪律，003+ 备档）。

## Agent 提示指南（新页面自检清单）

> 每个 UI 页面实施前逐项自检；完成后走查复核。来源：spec FR-019/020/021/022 收敛（决议 32 缺口④）。

- [ ] 四态齐备：首次空态/筛选空态/错误态（三件套+重试+保留输入）/加载态（骨架屏+超时转错误）
- [ ] 键盘可达：全部交互元素 Tab 可达+可见焦点（不被粘性头尾遮挡）；交互目标 ≥24×24px
- [ ] 页面有 skip link；标题层级不跳号；`document.title` 随路由更新
- [ ] 文案全部经 i18n key（zh/en 同步）——新代码硬编码用户可见字符串会被 lint 拦截
- [ ] 错误文案：发生了什么+怎么办（动词开头）；按钮动词短句主动语态；同一概念同一措辞
- [ ] 图标用 @ant-design/icons（不自绘）；非活跃线框/活跃填充
- [ ] 零硬编码色值（token 消费）；数值 tabular-nums
- [ ] 状态展示三通道（色+形+文字）；红色仅危急场景
- [ ] 表格关键列固定；筛选区与操作区分区清晰
- [ ] Header/Sider 等布局容器内自绘文本显式 `lineHeight`（antd 布局容器行高继承陷阱——见 Do's 顶栏溢出事故纪律）
- [ ] 走查含几何验证：文本/元素行盒边界落在容器边界内（`getBoundingClientRect` 断言，textContent 在场≠排版对）
- [ ] 动效（如有）：回答了什么状态变化？≤300ms？只动 transform/opacity？
- [ ] 对比度纪律（2026-12-25 起为建议级，非阻断）：SettingDrawer 全开后用户自选色可能低于 4.5:1——新页面默认配色仍按 4.5:1 设计，用户主动调整视为个人偏好
- [ ] 布局壳相关改动：ProLayout 官方插槽承载（headerTitleRender/actionsRender/menuItemRender）不自研壳逻辑；外观设置项走 appearance store 单点
