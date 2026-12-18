import type { components } from './types';

// 001 T4 数据分工（用户拍板 2026-12-16）：ProTable request 管列表分页（官方设计接口）；
// SWR 承载非分页数据——菜单/权限信息/租户下拉/详情；增删改后 mutate 精准失效。
// SWRConfig 全局 fetcher 绑 client.ts 的 request（见 src/app-root.tsx）。

/** T9 契约锚点（SC-002 前端面）：spec 变更 → gen:api → 此处 typecheck 红 */
export type UserProfileRespVO = components['schemas']['UserProfileRespVO'];
export type UserProfileLoginIp =
  components['schemas']['UserProfileRespVO']['loginIp'];

/** T5 登录页契约类型（AuthLoginReqVO 的 required 含 captchaVerification/social*——上游 @Schema 噪声，T19 已登记同家族（T19 指向 @NotNull 与 REQUIRED 并存型，此处为 schema 标 required 后端不校验型）） */
export type AuthLoginReqVO = components['schemas']['AuthLoginReqVO'];
export type AuthLoginRespVO = components['schemas']['AuthLoginRespVO'];
export type TenantRespVO = components['schemas']['TenantRespVO'];
export type AuthPermissionInfoRespVO =
  components['schemas']['AuthPermissionInfoRespVO'];
export type MenuVO = components['schemas']['MenuVO'];

/** T7 用户管理页契约类型（UserSaveReqVO 的 password 契约标 required 但后端 @AssertTrue
 *  编辑态跳过——T19 同家族 schema 噪声；UserUpdatePasswordReqVO/UserUpdateStatusReqVO
 *  字段级引用见各自表单） */
export type UserRespVO = components['schemas']['UserRespVO'];
export type UserSaveReqVO = components['schemas']['UserSaveReqVO'];
export type UserUpdatePasswordReqVO =
  components['schemas']['UserUpdatePasswordReqVO'];
export type UserUpdateStatusReqVO =
  components['schemas']['UserUpdateStatusReqVO'];
export type RoleSimpleRespVO = components['schemas']['RoleSimpleRespVO'];
export type DeptSimpleRespVO = components['schemas']['DeptSimpleRespVO'];
export type PageResultUserRespVO =
  components['schemas']['PageResultUserRespVO'];

/** T8 角色管理页契约类型。注意：role/simple-list 端点契约返回实为
 * CommonResultListRoleRespVO（RoleRespVO 而非 RoleSimpleRespVO——T7 复审 P3-1
 * 实锚），消费方按 RoleRespVO 引用；RoleSimpleRespVO 仅 UserProfileRespVO.roles
 * 内部引用，不直接消费 */
export type RoleRespVO = components['schemas']['RoleRespVO'];
export type RoleSaveReqVO = components['schemas']['RoleSaveReqVO'];
export type MenuSimpleRespVO = components['schemas']['MenuSimpleRespVO'];

/** T9 部门管理页契约类型（DeptSimpleRespVO 已于 T7 导出——user-form 消费）。
 * 注意：DeptSaveReqVO 的 name/sort/status 契约标 required（后端 @NotBlank/
 * @NotNull 实校验，非 T19 登记的 schema 噪声家族）；UserSimpleRespVO 为
 * 负责人下拉与列表负责人列映射用（user/simple-list 端点） */
export type DeptRespVO = components['schemas']['DeptRespVO'];
export type DeptSaveReqVO = components['schemas']['DeptSaveReqVO'];
export type UserSimpleRespVO = components['schemas']['UserSimpleRespVO'];

/** T10 租户管理页契约类型。注意：TenantSaveReqVO 的 8 字段契约标
 * required——username/password 为「仅创建必填」的 T19 同家族 schema 噪声
 * （后端 TenantSaveReqVO.isUsernameValid() @AssertTrue：id≠null 时完全不
 * 校验，源码实锚）；expireTime 契约标 date-time(string) 但官方前端提交
 * 毫秒时间戳（value-format="x"——后端 TimestampLocalDateTimeDeserializer
 * 接受数字，T7 createTime 实证反向通道）；TenantPackageSaveReqVO 的
 * menuIds/name/status 为后端 @NotNull/@NotEmpty 实校验（非噪声） */
export type TenantSaveReqVO = components['schemas']['TenantSaveReqVO'];
export type TenantPackageRespVO = components['schemas']['TenantPackageRespVO'];
export type TenantPackageSaveReqVO =
  components['schemas']['TenantPackageSaveReqVO'];
export type TenantPackageSimpleRespVO =
  components['schemas']['TenantPackageSimpleRespVO'];
export type PageResultTenantRespVO =
  components['schemas']['PageResultTenantRespVO'];
export type PageResultTenantPackageRespVO =
  components['schemas']['PageResultTenantPackageRespVO'];
