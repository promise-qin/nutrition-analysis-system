import { App as AntApp, ConfigProvider, theme as antdTheme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import { RouterProvider } from 'react-router';
import { SWRConfig } from 'swr';
import { router } from './router';
import { AppFeedbackBridge } from './api/feedback';
import { request } from './api/client';
import { useLocale } from './hooks/use-locale';
import { useTheme } from './hooks/use-theme';
import { useAppearance } from './hooks/use-appearance';
import {
  components as themeComponents,
  layoutComponents,
  seed as themeSeed,
} from './theme/tokens';

// 001 T3：ConfigProvider > antd <App>（holder 桥 React 树侧落点）> RouterProvider
// antd 官方要求 App 组件在 ConfigProvider 之下（Design Token 生效前提）；
// AppFeedbackBridge 挂 <App> 内取 useApp 实例（T2 feedback 桥闭合）。
// 001 T4：AppRoot 调 useLocale 驱动 ConfigProvider locale 联动（zh_CN/en_US）；
// SWRConfig 全局配置——fetcher 绑 T2 request，revalidateOnFocus 关（B 端防误刷），
// 其余项保持官方默认（shouldRetryOnError 等）；数据分工注记见 src/api/index.ts。
// 001 T11：ConfigProvider theme.algorithm 随 resolvedTheme 切换（antd 官方换肤
// 唯一入口）；theme 恒传对象——undefined↔object 切换会改变 Provider 结构触发
// 组件重挂载（antd 官方 FAQ）。AppShell 铺 colorBgLayout：antd CSS 变量挂
// ConfigProvider 渲染的 div 上，body 取不到 --ant-*（生产案例实证陷阱）。
// 002 T003：theme token 层合入 seed（FR-001 唯一来源 web/src/theme/tokens.ts）——
// token 与 algorithm 正交叠加（antd 官方语义：seed 覆写 + 算法换肤可组合）。
export function AppRoot() {
  const { locale } = useLocale();
  const { resolvedTheme } = useTheme();
  // 布局壳迁移（2026-12-25）：colorPrimary 从外观偏好派生（SettingDrawer 色板
  // 选择）——tokens.ts seed 仍是字体/圆角等其余 seed 的默认值事实源；theme
  // 恒传对象纪律不变（对象结构恒定，仅值变化，不触发重挂载）
  const { appearance } = useAppearance();

  return (
    <ConfigProvider
      locale={locale === 'en' ? enUS : zhCN}
      theme={{
        token: { ...themeSeed, colorPrimary: appearance.colorPrimary },
        components: { ...themeComponents, Layout: layoutComponents },
        algorithm:
          resolvedTheme === 'dark'
            ? antdTheme.darkAlgorithm
            : antdTheme.defaultAlgorithm,
      }}
    >
      <AntApp>
        <AppFeedbackBridge />
        <SWRConfig
          value={{
            fetcher: (key: string) => request(key),
            revalidateOnFocus: false,
          }}
        >
          <AppShell />
        </SWRConfig>
      </AntApp>
    </ConfigProvider>
  );
}

/** 001 T11：Shell div——页面底色铺 colorBgLayout（theme.useToken 取 Design Token） */
function AppShell() {
  const { token } = antdTheme.useToken();

  return (
    <div style={{ minHeight: '100vh', background: token.colorBgLayout }}>
      <RouterProvider router={router} />
    </div>
  );
}
