import { useSyncExternalStore } from 'react';
import {
  changeThemePreference,
  getResolvedTheme,
  getThemePreference,
  subscribeTheme,
  type ResolvedTheme,
  type ThemePreference,
} from '../theme';

// 001 T11：主题 hook——useSyncExternalStore 订阅模块级 store（React 18 正统 API，
// 订阅 matchMedia change 的 Vite 惯用模式同型）。useLocale 走 i18next 事件订阅，
// 两者形态对齐：外部 store 单例 + hook 薄封装。

export function useTheme(): {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  changeTheme: (next: ThemePreference) => void;
} {
  const preference = useSyncExternalStore(subscribeTheme, getThemePreference);
  const resolvedTheme = useSyncExternalStore(subscribeTheme, getResolvedTheme);

  return { preference, resolvedTheme, changeTheme: changeThemePreference };
}
