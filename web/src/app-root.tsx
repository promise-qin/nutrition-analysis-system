import { App as AntApp, ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import enUS from 'antd/locale/en_US';
import { RouterProvider } from 'react-router';
import { SWRConfig } from 'swr';
import { router } from './router';
import { AppFeedbackBridge } from './api/feedback';
import { request } from './api/client';
import { useLocale } from './hooks/use-locale';

// 001 T3：ConfigProvider > antd <App>（holder 桥 React 树侧落点）> RouterProvider
// antd 官方要求 App 组件在 ConfigProvider 之下（Design Token 生效前提）；
// AppFeedbackBridge 挂 <App> 内取 useApp 实例（T2 feedback 桥闭合）。
// 001 T4：AppRoot 调 useLocale 驱动 ConfigProvider locale 联动（zh_CN/en_US）；
// SWRConfig 全局配置——fetcher 绑 T2 request，revalidateOnFocus 关（B 端防误刷），
// 其余项保持官方默认（shouldRetryOnError 等）；数据分工注记见 src/api/index.ts。
export function AppRoot() {
  const { locale } = useLocale();
  return (
    <ConfigProvider locale={locale === 'en' ? enUS : zhCN}>
      <AntApp>
        <AppFeedbackBridge />
        <SWRConfig
          value={{
            fetcher: (key: string) => request(key),
            revalidateOnFocus: false,
          }}
        >
          <RouterProvider router={router} />
        </SWRConfig>
      </AntApp>
    </ConfigProvider>
  );
}
