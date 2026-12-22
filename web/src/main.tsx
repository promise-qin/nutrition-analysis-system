// 001 T4：i18n 初始化必须先于渲染（react-i18next 官方口径）——此 import 置顶勿动。
import './i18n';
// 001 T11：主题 store 初始化同样先于渲染（html[data-theme]/colorScheme 先于首帧设置）。
import './theme';
// 002 T006c：antd 官方全局重置（body margin 归零根治页面四周 8px 白边——normalize
// 风格 246 行，含 box-sizing 全局 border-box/html sans-serif 兜底）。必须先于
// global.css（层叠顺序：reset 先生效，自定义样式后覆盖）。
import 'antd/dist/reset.css';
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
