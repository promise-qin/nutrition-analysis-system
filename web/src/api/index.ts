import type { components } from './types';

/** T9 契约锚点（SC-002 前端面）：spec 变更 → gen:api → 此处 typecheck 红 */
export type UserProfileRespVO = components['schemas']['UserProfileRespVO'];
export type UserProfileLoginIp =
  components['schemas']['UserProfileRespVO']['loginIp'];
