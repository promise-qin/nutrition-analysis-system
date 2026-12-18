// 001 T11：主题 store（模块级单例，镜像 i18n.ts 的"先于渲染初始化"模式）。
// 三态双层模型（next-themes 同构）：ThemePreference=用户选择（含 'system'），
// ResolvedTheme=派生实际主题（喂 ConfigProvider algorithm）。
// React 消费走 useSyncExternalStore（hooks/use-theme.ts）；本模块零 React 依赖。
//
// 存储语义：'system' 时移除 localStorage 键——"无存储=跟随系统"（tasks.md:51
// 场景③"清除 localStorage 选择→跟随系统偏好"与显式选"跟随系统"同一入口）。

export const THEME_STORAGE_KEY = 'theme';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const MEDIA_QUERY = '(prefers-color-scheme: dark)';

type Listener = () => void;
const listeners = new Set<Listener>();

let preference: ThemePreference = detectInitialThemePreference();

/** localStorage 读取（无效值兜底 'system'） */
function detectInitialThemePreference(): ThemePreference {
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}

/** 系统偏好 → 派生主题（纯函数） */
function resolveTheme(p: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (p === 'system') {
    return systemDark ? 'dark' : 'light';
  }
  return p;
}

function systemDark(): boolean {
  return window.matchMedia(MEDIA_QUERY).matches;
}

/** 主题侧副作用单点（镜像 syncLocaleSideEffects）：html[data-theme] + color-scheme。
 *  color-scheme 使浏览器原生控件（滚动条/输入框/表单）与 overscroll 画布随主题明暗。 */
function syncThemeSideEffects(resolved: ResolvedTheme): void {
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

/** 系统偏好变化：仅 preference='system' 时需重派生（显式选择不受系统影响） */
const mediaQuery = window.matchMedia(MEDIA_QUERY);
mediaQuery.addEventListener('change', () => {
  if (preference === 'system') {
    syncThemeSideEffects(getResolvedTheme());
    notify();
  }
});

// 模块加载即执行初始副作用——先于 React 首帧，html 属性早于任何内容渲染
syncThemeSideEffects(getResolvedTheme());

export function getThemePreference(): ThemePreference {
  return preference;
}

export function getResolvedTheme(): ResolvedTheme {
  return resolveTheme(preference, systemDark());
}

export function subscribeTheme(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function changeThemePreference(next: ThemePreference): void {
  if (next === preference) {
    return;
  }
  preference = next;
  if (next === 'system') {
    localStorage.removeItem(THEME_STORAGE_KEY);
  } else {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  }
  syncThemeSideEffects(getResolvedTheme());
  notify();
}
