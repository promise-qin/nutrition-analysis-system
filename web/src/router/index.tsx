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
          { index: true, lazy: () => import('../pages/not-implemented') },
          {
            path: 'system',
            children: [
              { path: 'user', lazy: () => import('../pages/not-implemented') },
              { path: 'role', lazy: () => import('../pages/not-implemented') },
              { path: 'dept', lazy: () => import('../pages/not-implemented') },
              {
                path: 'tenant',
                children: [
                  {
                    path: 'list',
                    lazy: () => import('../pages/not-implemented'),
                  },
                  {
                    path: 'package',
                    lazy: () => import('../pages/not-implemented'),
                  },
                ],
              },
            ],
          },
          { path: '*', lazy: () => import('../pages/not-implemented') },
        ],
      },
    ],
  },
]);
