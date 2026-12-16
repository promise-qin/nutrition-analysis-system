import { useEffect } from 'react';
import { App, message as staticMessage } from 'antd';
import type { MessageInstance } from 'antd/es/message/interface';

// 001 T2：antd 统一错误呈现 holder 桥（官方 App 组件"全局场景"模式）
// 静态 message 不经 ConfigProvider（antd 官方 WARNING：locale/深色主题不生效）；
// T3 在根组件 <App> 内挂 <AppFeedbackBridge /> 后，notifyError 走 App.useApp 实例。
// 桥接完成前的 fallback 仍是静态 message——T2-T3 窗口骨架页无请求发出，属防御性兜底。

let messageInstance: MessageInstance | null = null;

/** 统一错误呈现：登录失败/无权限/网络异常等场景的唯一出口（FR-009） */
export function notifyError(content: string): void {
  (messageInstance ?? staticMessage).error(content);
}

/** 挂在 antd <App> 内的 placeholder 组件：把 useApp 的 message 实例注入本模块 */
export function AppFeedbackBridge(): null {
  const { message } = App.useApp();
  // 赋值走 useEffect：render 必须纯净（react-hooks/globals 规则——antd 官方示例的 render 赋值形态过不了本仓 lint）
  useEffect(() => {
    messageInstance = message;
  }, [message]);
  return null;
}
