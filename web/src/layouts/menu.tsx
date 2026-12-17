import type { ReactNode } from 'react';
import {
  ApartmentOutlined,
  BarsOutlined,
  HomeOutlined,
  IdcardOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import type { MenuVO } from '../api';

// 001 T6：菜单白名单交集过滤 + Iconify 图标静态映射（用户拍板 2026-12-17）。
// 过滤口径：后端菜单树 ∩ 静态路由注册表（T3 router/index.tsx）——admin（super_admin）
// 拿全量 882 节点/27 顶级目录，其中 25 个模块目录的 API 在 vendored 后端不存在
// （仅 system+infra 两模块，/infra 白名单无命中同剪）；
// vue-element-admin filterAsyncRoutes / element-plus-admin componentMap+剪枝同型。
// 图标口径：白名单内 icon 全集恰 7 个（种子 SQL 实证），静态映射零新依赖零网络；
// 未识别 icon 无图标兜底（不报错）；002+ 菜单大增时再评估 Iconify 本地集（芋道同款方案）。

type MenuItem = NonNullable<MenuProps['items']>[number];

/** 渲染白名单：与 T3 静态路由注册表逐一对齐（种子 system_menu path 实证） */
const RENDER_WHITELIST = new Set([
  '/system/user',
  '/system/role',
  '/system/dept',
  '/system/tenant/list',
  '/system/tenant/package',
]);

/** Iconify 字符串 → antd 图标静态映射（白名单内全集） */
const ICON_MAP: Record<string, ReactNode> = {
  'ep:tools': <TeamOutlined />, // 系统管理（顶级目录）
  'ep:avatar': <UserOutlined />, // 用户管理
  'ep:user': <IdcardOutlined />, // 角色管理
  'fa:address-card': <ApartmentOutlined />, // 部门管理
  'fa-solid:house-user': <HomeOutlined />, // 租户管理（目录）
  'ep:house': <HomeOutlined />, // 租户列表
  'fa:bars': <BarsOutlined />, // 租户套餐
};

/** 父子 path 拼接（种子实证：根节点 path='/system'、子节点 'user'；父已含尾斜杠则直接连） */
function joinPath(parent: string, child: string): string {
  if (parent === '') {
    return child; // 根层：parentPath 空串，子 path 已自带前导斜杠（如 '/system'）
  }
  return parent.endsWith('/') ? `${parent}${child}` : `${parent}/${child}`;
}

interface MenuNode {
  menu: MenuVO;
  /** 根到本节点的完整路由路径（父目录 path 与子菜单 path 拼接） */
  path: string;
}

/** 递归拼接完整路径（目录 path 为相对段）；保持后端 buildMenuTree 的 sort 顺序，不重排 */
function withPaths(
  menus: MenuVO[] | undefined,
  parentPath: string,
): MenuNode[] {
  return (menus ?? []).map((menu) => ({
    menu,
    path: menu.path ? joinPath(parentPath, menu.path) : parentPath,
  }));
}

/**
 * 白名单交集过滤：叶子命中白名单保留；父节点有任一保留后代则保留（整树剪枝）。
 * 纯函数——不改入参数据（SWR 缓存对象不可变原则），过滤结果为新建的节点数组。
 * 后端 AuthConvert.buildMenuTree 已移除按钮型节点并按 sort 排序——此处不判型不重排。
 * 顶级外链节点（https://... 开发文档类）天然不命中白名单，被同一规则剪除。
 */
export function filterMenuTree(
  menus: MenuVO[] | undefined,
  parentPath = '',
): MenuNode[] {
  const kept: MenuNode[] = [];
  for (const node of withPaths(menus, parentPath)) {
    const keptChildren = node.menu.children?.length
      ? filterMenuTree(node.menu.children, node.path)
      : [];
    if (keptChildren.length > 0) {
      kept.push({
        menu: { ...node.menu, children: keptChildren.map((c) => c.menu) },
        path: node.path,
      });
    } else if (!node.menu.children?.length && RENDER_WHITELIST.has(node.path)) {
      kept.push(node);
    }
  }
  return kept;
}

/** 过滤后的菜单树 → antd Menu items（key=完整 path，onClick 导航由布局侧承担） */
export function toMenuItems(nodes: MenuNode[]): MenuItem[] {
  return nodes.map(({ menu, path }) => {
    const childNodes = withPaths(menu.children, path);
    const children =
      childNodes.length > 0 ? toMenuItems(childNodes) : undefined;
    const icon =
      menu.icon !== undefined && menu.icon in ICON_MAP
        ? ICON_MAP[menu.icon]
        : undefined;
    return {
      key: path,
      label: menu.name,
      ...(icon !== undefined ? { icon } : {}),
      ...(children !== undefined ? { children } : {}),
    };
  });
}
