import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useMatches } from 'react-router';
import type { RouteHandle, TitleKey } from '../layouts/app-page-container';

// 002 T008：document.title 路由联动（WCAG 2.4.2——页面用途可辨识）。
// react-router 7 data Router 官方模式：useMatches 读路由 handle 元数据，
// 取末位携带 titleKey 的 match（与 AppPageContainer 同一事实源）。
// title 依赖项含 t() 结果——语言切换时翻译变化自动重设标题。
// 登录路由无 handle 不渲染本布局，标题保持 index.html 静态值。

export function useDocumentTitle(): void {
  const { t } = useTranslation();

  const matches = useMatches() as { handle?: RouteHandle }[];
  const last = [...matches]
    .reverse()
    .find((m): m is { handle: RouteHandle & { titleKey: TitleKey } } =>
      Boolean(m.handle?.titleKey),
    );

  const title = last ? t(last.handle.titleKey) : null;

  useEffect(() => {
    // 未命中 titleKey（如 * 占位路由）不动标题——保持上一有效标题
    if (title !== null) {
      document.title = `${title} - ${t('app.name')}`;
    }
  }, [title, t]);
}
