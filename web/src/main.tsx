// 001 T4：i18n 初始化必须先于渲染（react-i18next 官方口径）——此 import 置顶勿动。
import './i18n';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppRoot } from './app-root';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppRoot />
  </React.StrictMode>,
);
