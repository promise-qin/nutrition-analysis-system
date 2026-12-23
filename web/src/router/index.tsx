import {
  createBrowserRouter,
  redirect,
  type LoaderFunctionArgs,
} from 'react-router';
import { TOKEN_KEYS } from '../api/client';
import { RootErrorBoundary } from './error-boundary';

// 001 T3：路由表（react-router 7 data 模式——createBrowserRouter + RouterProvider）
// 静态路由注册表：path 与后端种子菜单（system_menu 表）精确对齐——T6 侧边菜单点击即路由跳转；
// 未映射 path（menu/post/dict/log 等存量菜单）落受保护区内 * 占位页，与 404 语义分离。
// 懒加载用官方 route.lazy 路由模块约定：模块具名导出 Component，解析后合并进路由对象永久静态化。
// 002 T006：各路由 handle 携带 titleKey（页面标题/面包屑经 useMatches 自组装——FR-008）；
// 首页 index 从 not-implemented 换为 workbench 工作台占位（FR-015 决议 2 口径）。

/** 认证守卫（pathless layout route 的 loader——官方 loader 守卫模式，单点判全树生效） */
function authGuard({ request }: LoaderFunctionArgs) {
  const token = localStorage.getItem(TOKEN_KEYS.access);
  if (token === null) {
    const url = new URL(request.url);
    const from = encodeURIComponent(url.pathname + url.search);
    return redirect(`/login?from=${from}`);
  }
  return null;
}

export const router = createBrowserRouter([
  {
    ErrorBoundary: RootErrorBoundary,
    children: [
      {
        path: '/login',
        lazy: () => import('../pages/login'),
      },
      {
        loader: authGuard,
        lazy: () => import('../layouts/main'),
        children: [
          {
            index: true,
            handle: { titleKey: 'workbench.title' },
            lazy: () => import('../pages/workbench'),
          },
          {
            path: 'system',
            handle: { titleKey: 'pageHeader.system' },
            children: [
              {
                path: 'user',
                handle: { titleKey: 'pageHeader.user' },
                lazy: () => import('../pages/user'),
              },
              {
                path: 'role',
                handle: { titleKey: 'pageHeader.role' },
                lazy: () => import('../pages/role'),
              },
              {
                path: 'dept',
                handle: { titleKey: 'pageHeader.dept' },
                lazy: () => import('../pages/dept'),
              },
              {
                path: 'tenant',
                handle: { titleKey: 'pageHeader.tenant' },
                children: [
                  {
                    path: 'list',
                    handle: { titleKey: 'pageHeader.tenantList' },
                    lazy: () => import('../pages/tenant'),
                  },
                  {
                    path: 'package',
                    handle: { titleKey: 'pageHeader.tenantPackage' },
                    lazy: () => import('../pages/tenant-package'),
                  },
                ],
              },
            ],
          },
          // 顶栏成熟范式改造（2026-12-23）：用户菜单占位路由两条——个人中心/
          // 偏好设置（not-implemented 同款处理，仅经顶栏用户菜单可达，不进
          // 侧栏菜单白名单；004+ 有真页面时替换）
          {
            path: 'profile',
            handle: { titleKey: 'layout.profile' },
            lazy: () => import('../pages/not-implemented'),
          },
          {
            path: 'preferences',
            handle: { titleKey: 'layout.preferences' },
            lazy: () => import('../pages/not-implemented'),
          },
          { path: '*', lazy: () => import('../pages/not-implemented') },
        ],
      },
    ],
  },
]);
