import type { components } from './types';

// 001 T4 数据分工（用户拍板 2026-12-16）：ProTable request 管列表分页（官方设计接口）；
// SWR 承载非分页数据——菜单/权限信息/租户下拉/详情；增删改后 mutate 精准失效。
// SWRConfig 全局 fetcher 绑 client.ts 的 request（见 src/app-root.tsx）。

/** T9 契约锚点（SC-002 前端面）：spec 变更 → gen:api → 此处 typecheck 红 */
export type UserProfileRespVO = components['schemas']['UserProfileRespVO'];
export type UserProfileLoginIp =
  components['schemas']['UserProfileRespVO']['loginIp'];
