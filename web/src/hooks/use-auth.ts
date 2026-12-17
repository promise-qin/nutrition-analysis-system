import useSwr from 'swr';
import { TOKEN_KEYS, request } from '../api/client';
import type { AuthPermissionInfoRespVO } from '../api';

// 001 T6：认证 hook——get-permission-info 经 SWR 承载（T4 数据分工：非分页数据），
// logout 单点收口（登出容错 + 整页跳转）。
// T7 usePermission 届时从同一 SWR key 派生（SWR 按 key 去重，无重复请求）——本 hook 是其数据源单点。

/** SWR key：get-permission-info（与 T5 主布局最小顶栏既有调用同 key，缓存不迁移成本）。
 * 001 T7 导出供 usePermission 共用——SWR 按 key 去重，同 key 无重复请求 */
export const PERMISSION_INFO_KEY = '/system/auth/get-permission-info';

export function useAuth(): {
  permissionInfo: AuthPermissionInfoRespVO | undefined;
  logout: () => Promise<void>;
} {
  const { data: permissionInfo } =
    useSwr<AuthPermissionInfoRespVO>(PERMISSION_INFO_KEY);

  const logout = async (): Promise<void> => {
    try {
      await request('/system/auth/logout', { method: 'POST' });
    } catch {
      // 芋道同款容错（FR-002）：登出 API 失败仍清本地态跳登录——防登出被后端异常卡死
    }
    localStorage.removeItem(TOKEN_KEYS.access);
    localStorage.removeItem(TOKEN_KEYS.refresh);
    // 整页跳转（client.ts 401 路径同款理由）：清空 SWR 缓存与模块态，
    // 防换账号后 get-permission-info 缓存跨会话残留（SPA navigate 不重载模块）
    window.location.href = '/login';
  };

  return { permissionInfo, logout };
}
