import { useTranslation } from 'react-i18next';
import {
  LOCALE_STORAGE_KEY,
  syncLocaleSideEffects,
  type AppLocale,
} from '../i18n';

// 001 T4：语言 hook——useTranslation 订阅 languageChanged（默认行为），语言切换自动重渲染。
// changeLocale 单点收口：changeLanguage + localStorage 持久化 + dayjs/document.lang 副作用（i18n.ts 导出）。

export function useLocale(): {
  locale: AppLocale;
  changeLocale: (lng: AppLocale) => void;
} {
  const { i18n: instance } = useTranslation();
  const locale: AppLocale = instance.language === 'en' ? 'en' : 'zh';

  const changeLocale = (lng: AppLocale): void => {
    void instance.changeLanguage(lng);
    localStorage.setItem(LOCALE_STORAGE_KEY, lng);
    syncLocaleSideEffects(lng);
  };

  return { locale, changeLocale };
}
