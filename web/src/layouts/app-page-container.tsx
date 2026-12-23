import type { ReactNode } from 'react';
import { PageContainer } from '@ant-design/pro-components';
import type { BreadcrumbProps } from 'antd';
import { useTranslation } from 'react-i18next';
import { useMatches } from 'react-router';
import type zh from '../locales/zh';

// 002 T006：共享页面容器（FR-008 统一页面骨架）——六页复用单点。
// title 与面包屑均从路由 handle.titleKey 派生（router/index.tsx 各路由
// 声明），页面侧零配置；面包屑路径与侧栏菜单层级同构（同一 handle 链）。

/** zh 资源深层键路径联合（如 'pageHeader.user'）——handle.titleKey 类型锚，
 *  错 key 编译期即红（与 i18next CustomTypeOptions 注册同一事实源） */
export type DeepKeyPaths<T> = T extends string
  ? never
  : {
      [K in keyof T & string]: T[K] extends string
        ? K
        : `${K}.${DeepKeyPaths<T[K]>}`;
    }[keyof T & string];

export type TitleKey = DeepKeyPaths<typeof zh>;

/** 路由 handle 元数据约定（router/index.tsx 各路由声明） */
export interface RouteHandle {
  titleKey?: TitleKey;
}

/** 携带 titleKey 的 match（filter 类型谓词收窄后 handle.titleKey 恒存在） */
interface TitledMatch {
  handle: RouteHandle & { titleKey: TitleKey };
}

/**
 * useMatches → 面包屑 items + 页头 title：过滤携带 titleKey 的 match，
 * 按路由层级组装（父目录在前、当前页末位）。
 */
export function AppPageContainer({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  const matches = useMatches() as { handle?: RouteHandle }[];
  const titled = matches.filter(
    (m): m is TitledMatch => m.handle?.titleKey !== undefined,
  );
  const items: BreadcrumbProps['items'] = titled.map((m) => ({
    title: t(m.handle.titleKey),
  }));
  // noUncheckedIndexedAccess：末位元素可能 undefined，防护后取 title
  const last = titled[titled.length - 1];
  const title = last !== undefined ? t(last.handle.titleKey) : '';

  return (
    <PageContainer title={title} breadcrumb={{ items }}>
      {children}
    </PageContainer>
  );
}
