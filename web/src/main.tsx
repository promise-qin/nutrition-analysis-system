// 001 T4：i18n 初始化必须先于渲染（react-i18next 官方口径）——此 import 置顶勿动。
import './i18n';
// 001 T11：主题 store 初始化同样先于渲染（html[data-theme]/colorScheme 先于首帧设置）。
import './theme';
// 002 T003：全局 CSS 规则（tabular-nums 等宽数字）先于渲染导入。
import './theme/global.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppRoot } from './app-root';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppRoot />
  </React.StrictMode>,
);
