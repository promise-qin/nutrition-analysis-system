import { notifyError } from './feedback';

// 001 T2：fetch client 薄封装（plan B4，芋道官方 axios service.ts 的 fetch 等价物，零新依赖）
// 要点：baseURL /admin-api；请求头两类分开注入（Authorization 白名单跳过 / tenant-id 全请求携带）；
// CommonResult 解包（HTTP 恒 200，业务码在响应体——AuthenticationEntryPointImpl 不设 HTTP 状态码）；
// 业务码 401 单飞锁（并发 401 只跳一次）+ 403 提示不跳转；统一错误呈现走 feedback.ts holder 桥。

export const TOKEN_KEYS = {
  access: 'accessToken',
  refresh: 'refreshToken',
} as const;

export const TENANT_ID_KEY = 'tenantId';

/** 业务错误（code 非 0）：SWR/ProTable 拿到的 rejected 值，携带 code+msg 供调用方判定 */
export class ApiError extends Error {
  readonly code: number;
  readonly msg: string;

  constructor(code: number, msg: string) {
    super(msg);
    this.name = 'ApiError';
    this.code = code;
    this.msg = msg;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  /** 查询参数（URLSearchParams 序列化；undefined/null 跳过——T7 ProTable 分页即用） */
  params?: Record<string, unknown>;
  /** JSON body（自动 JSON.stringify + Content-Type） */
  body?: unknown;
}

const BASE_URL = '/admin-api';

const REQUEST_TIMEOUT_MS = 30_000;

// token 注入白名单：001 前端实际消费的匿名端点（@PermitAll 源码实锚——AuthController/TenantController）。
// 注意这是后端 @PermitAll 全集的子集（后端 admin 侧 @PermitAll 共 13 处）：新增匿名端点调用时同步扩此处；
// 白名单外端点带过期 token 调用 @PermitAll 不报错（后端忽略该头），但属维护口径漂移。
const TOKEN_SKIP_PATHS = [
  '/system/auth/login',
  '/system/auth/refresh-token',
  '/system/tenant/get-id-by-name',
  '/system/tenant/simple-list',
  '/system/tenant/get-by-website',
];

// 业务码 401 并发单飞锁（芋道官方 isRelogin 同型思想）：首个 401 清 token 整页跳登录，
// 后续并发 401 直接 reject 不重复跳；锁生命周期即页面生命周期（整页跳转后随重载归零，无需重置）。
let redirectingToLogin = false;

function buildUrl(path: string, params?: Record<string, unknown>): string {
  const url = `${BASE_URL}${path}`;
  if (!params) {
    return url;
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      continue;
    }
    // 数组发重复 key（createTime=..&createTime=..）——Spring 表单绑定
    // LocalDateTime[] 按元素解析的语义形态（T10 001 复审 P2-2 实证通道；
    // delete-list 的 ids 逗号串为调用方手拼 query，不经此通道）
    if (Array.isArray(value)) {
      for (const item of value) {
        search.append(key, String(item));
      }
      continue;
    }
    search.append(key, String(value));
  }
  const query = search.toString();
  return query ? `${url}?${query}` : url;
}

function redirectUnauthorizedToLogin(): void {
  if (redirectingToLogin) {
    return;
  }
  redirectingToLogin = true;
  localStorage.removeItem(TOKEN_KEYS.access);
  localStorage.removeItem(TOKEN_KEYS.refresh);
  const from = encodeURIComponent(
    `${window.location.pathname}${window.location.search}`,
  );
  // 整页跳转（芋道官方同款）：会话失效时清空 SWR 缓存与全部模块态，防换账号后缓存跨会话残留
  // reason=expired 供登录页显示"登录已过期"（T5，2026-12-16 pending-rules「401 过期提示」条销项——区分守卫跳转的"无 token 深链"）
  window.location.href = `/login?from=${from}&reason=expired`;
}

async function request<T>(path: string, options?: RequestOptions): Promise<T> {
  const method = options?.method ?? 'GET';
  const headers = new Headers();

  // tenant-id 全请求携带（TenantSecurityWebFilter 每请求强制校验；@TenantIgnore 端点带了也无感）
  const tenantId = localStorage.getItem(TENANT_ID_KEY);
  if (tenantId !== null) {
    headers.set('tenant-id', tenantId);
  }

  // Authorization 白名单端点跳过（@PermitAll 无需 token；logout 不在白名单——带 token 调用是正确行为）
  const skipToken = TOKEN_SKIP_PATHS.some((prefix) => path.startsWith(prefix));
  if (!skipToken) {
    const token = localStorage.getItem(TOKEN_KEYS.access);
    if (token !== null) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  if (options?.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options?.params), {
      method,
      headers,
      body: options?.body === undefined ? null : JSON.stringify(options.body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    // 网络错误/超时（fetch 只 reject TypeError 与 AbortError）——统一包 ApiError(-1)
    // （T5，2026-12-16 pending-rules「401 过期提示与网络错误类型统一」条销项：SWR/调用方 rejected 类型统一为 ApiError，可按 code 分支）
    notifyError('网络连接异常，请稍后重试');
    throw new ApiError(-1, '网络连接异常，请稍后重试');
  }

  if (!response.ok) {
    // HTTP 非 2xx（仅网关/代理层 5xx——后端业务错误恒 200）
    notifyError(`请求失败（HTTP ${response.status}），请稍后重试`);
    throw new ApiError(response.status, `HTTP ${response.status}`);
  }

  // CommonResult 解包：契约类型三字段全可选（无 required 约束），运行时按实际字段收窄
  const result = (await response.json()) as {
    code?: number;
    msg?: string;
    data?: unknown;
  };

  if (result.code === 0) {
    return result.data as T;
  }

  const code = result.code ?? -1;
  const msg = result.msg ?? '未知错误';

  if (code === 401) {
    redirectUnauthorizedToLogin();
    throw new ApiError(code, msg);
  }

  // 403 与其他业务错误：统一呈现后端中文 msg（FR-009），不跳转
  notifyError(msg);
  throw new ApiError(code, msg);
}

export { request };
