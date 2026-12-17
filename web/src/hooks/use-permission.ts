import useSwr from 'swr';
import { PERMISSION_INFO_KEY } from './use-auth';
import type { AuthPermissionInfoRespVO } from '../api';

// 001 T7：按钮级权限 hook（plan D9）——按 permissions 字符串数组精确匹配
// （super_admin 的 permissions 为全量菜单串——PermissionServiceImpl 超管短路返回
// 全部菜单，AuthConvert 把 permission 串全量入集合，无需通配符处理）。
// 数据源复用 use-auth 同一 SWR key（T6 注记兑现——按 key 去重，无重复请求）。

export function usePermission(): {
  /** 是否拥有指定权限串（如 'system:user:create'）；加载中/无权限信息时恒 false */
  has: (permission: string) => boolean;
} {
  const { data: permissionInfo } =
    useSwr<AuthPermissionInfoRespVO>(PERMISSION_INFO_KEY);

  const permissions = permissionInfo?.permissions;
  const has = (permission: string): boolean =>
    permissions?.includes(permission) ?? false;

  return { has };
}
