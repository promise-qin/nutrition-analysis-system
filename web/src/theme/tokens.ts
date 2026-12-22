// 002 T003：设计令牌唯一事实源（FR-001）——全仓 Seed 级视觉决策单点落位。
// 先搭后调拍板（2026-12-21）：当前 colorPrimary 沿用 antd 默认值显式落位，
// 体系搭建期保留；调色为后续独立决策（单点改此处，达标候选色 A1/A2/A3
// 留档 specs/002-ui-design/research.md §8）。
// 调研惯例（croupier 项目同款纪律）：将来对 antd 默认值的任何刻意偏离，
// 修改处须附 WCAG 对比度实测依据注释（如主按钮白字比值），无依据不改。
// 深色主题主色由 darkAlgorithm 自动派生——勿手动分叉"深色专用主色"
// （antd 外项目手动 colorPrimaryDark 分叉做法，本仓不走）。
// Map/Alias/Component 层零覆写（plan 决议 14：纯 antd 原生路线，语义色
// 由 seed 经 antd 算法派生；警示疲劳纪律属 DESIGN.md 使用规则非 token 覆写）。
import type { ThemeConfig } from 'antd';

export const seed = {
  // FR-002 低饱和医疗蓝主色（antd 默认值显式化——先搭后调）
  colorPrimary: '#1677FF',
  // FR-017 中文字体栈（GitHub Primer 系统字体栈哲学，零 webfont）
  fontFamily:
    "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif",
  // B 端克制圆角（antd 默认值显式化）
  borderRadius: 6,
} satisfies NonNullable<ThemeConfig['token']>;

// 恒传对象占位（防 undefined↔object 切换触发组件重挂载——antd 官方 FAQ，
// 001 T11 已知陷阱沿用）。组件级覆写将来按需增量添加，当前零覆写。
export const components: NonNullable<ThemeConfig['components']> = {};

// 002 T006b：布局组件 token（Layout 层——全浅色框架，2026-12-22 用户拍板。
// 调研依据：antd Pro 5/TDesign/Soybean/Arco 新派默认全浅色，医疗同类产品同路线，
// 与 FR-002 低饱和医疗蓝方向吻合；"深色顶栏"在开源 admin 默认中基本不存在）。
// 深色主题兼容：**antd Layout 组件默认 headerBg/siderBg 写死深藏青不随算法派生**
// （antd 6 源码 prepareComponentToken 实锚），浅色框架靠 main.tsx 内联语义
// token 覆写（headerBg 取 colorBgContainer——随浅/深算法派生双主题自动）；此处
// 只覆写与默认有偏离的尺度项（headerHeight 64→56 主流档——antd Pro 5/Soybean
// 同值），**勿删 main.tsx 覆写否则浅色回退顶黑**。bodyBg 走 colorBgLayout 派生
// 无需覆写。hex 只落本文件（SC-001 白名单），此处恰好零新增 hex。
export const layoutComponents: NonNullable<
  ThemeConfig['components']
>['Layout'] = {
  headerHeight: 56,
};
