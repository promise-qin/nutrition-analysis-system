import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/en';
import dayjs from 'dayjs';
import zh from './locales/zh';
import en from './locales/en';

// 001 T4：i18n 入口初始化（react-i18next 官方口径——入口处一次性 init，先于渲染；
// main.tsx 置顶 import './i18n'）。静态资源内联，同步完成，无 Suspense 需求。
// 语言检测（手写，不引 i18next-browser-languagedetector，保持零新依赖）：
// localStorage.locale → navigator.language（startsWith('en')→en）→ zh 兜底。

export const LOCALE_STORAGE_KEY = 'locale';
export type AppLocale = 'zh' | 'en';

/** i18next 'zh'/'en' ↔ dayjs 'zh-cn'/'en' 的单点映射（dayjs 无 'zh' 键） */
const DAYJS_LOCALE: Record<AppLocale, string> = { zh: 'zh-cn', en: 'en' };

/** 语言侧副作用单点：dayjs locale + document lang（antd 官方要求 dayjs 同步，否则日期组件文案不随语言变） */
export function syncLocaleSideEffects(lng: AppLocale): void {
  dayjs.locale(DAYJS_LOCALE[lng]);
  document.documentElement.lang = lng;
}

function detectInitialLocale(): AppLocale {
  const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
  if (stored === 'zh' || stored === 'en') {
    return stored;
  }
  return navigator.language.startsWith('en') ? 'en' : 'zh';
}

const initialLocale = detectInitialLocale();
syncLocaleSideEffects(initialLocale);

void i18next.use(initReactI18next).init({
  resources: {
    zh: { translation: zh },
    en: { translation: en },
  },
  lng: initialLocale,
  fallbackLng: 'zh',
  interpolation: {
    // React 已转义渲染文本，官方口径关掉 i18next 转义
    escapeValue: false,
  },
});

export { i18next as i18n };
