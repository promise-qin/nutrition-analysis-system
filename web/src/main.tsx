import React from 'react';
import ReactDOM from 'react-dom/client';
import { App as AntApp, ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { RouterProvider } from 'react-router';
import { router } from './router';
import { AppFeedbackBridge } from './api/feedback';

// 001 T3：入口——ConfigProvider > antd <App>（holder 桥 React 树侧落点）> RouterProvider
// antd 官方要求 App 组件在 ConfigProvider 之下（Design Token 生效前提）；
// AppFeedbackBridge 挂 <App> 内取 useApp 实例（T2 feedback 桥闭合）。
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider locale={zhCN}>
      <AntApp>
        <AppFeedbackBridge />
        <RouterProvider router={router} />
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>,
);
