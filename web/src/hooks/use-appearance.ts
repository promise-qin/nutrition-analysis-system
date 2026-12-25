import { useSyncExternalStore } from 'react';
import {
  APPEARANCE_STORAGE_KEY,
  changeAppearance,
  COLOR_LIST,
  DEFAULT_APPEARANCE,
  getAppearance,
  subscribeAppearance,
  type Appearance,
} from '../theme/appearance';

// 外观偏好 hook（2026-12-25 布局壳迁移批次）——useSyncExternalStore 订阅
// theme/appearance.ts 模块级 store。useTheme/useLocale 同型（001 T11 纪律：
// 外部 store 单例 + hook 薄封装）。

export {
  APPEARANCE_STORAGE_KEY,
  COLOR_LIST,
  DEFAULT_APPEARANCE,
  changeAppearance,
  type Appearance,
};

export function useAppearance(): {
  appearance: Appearance;
  setAppearance: (next: Partial<Appearance>) => void;
} {
  const appearance = useSyncExternalStore(
    subscribeAppearance,
    getAppearance,
  );
  return { appearance, setAppearance: changeAppearance };
}
