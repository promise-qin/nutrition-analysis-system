import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  ConfigProvider,
  Form,
  Input,
  Select,
  theme,
} from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import useSwr from 'swr';
import { TENANT_ID_KEY, TOKEN_KEYS, request } from '../../api/client';
import type { AuthLoginReqVO, AuthLoginRespVO, TenantRespVO } from '../../api';
import { seed as themeSeed } from '../../theme/tokens';

// 001 T5：登录页（plan C6）——租户下拉（simple-list 匿名拉取）+ 账号密码表单 + from 回跳。
// 无验证码（FR-008：后端 yudao.captcha.enable 本地已关，不发送 captchaVerification）。
// 成熟规范参照：芋道官方 LoginForm（防双提交同步锁/失败不清空表单/站内路径守卫）、
// react-router 官方教程（navigate replace）。
// 002 T009：v8 定稿重设计——一体画布（global.css .login-canvas 三层渐变+网格纹理）
// + 左 58% 品牌叙事区（900px 以下隐藏）+ 右 42% Stripe 工艺登录卡。
// SC-004 红线：本组件表单逻辑（租户/token/回跳/防双提交）零行为变更，
// 重构仅限外层容器与品牌区 JSX；嵌套 ConfigProvider 锁浅色（antd 官方
// 局部主题通道）——登录页是品牌门面，不随深色主题翻转（2026-12-23 拍板）。

/** 登录回跳站内守卫（芋道 resolveLoginRedirect 同型）：只接受站内绝对路径，防 ?from=//evil.com 开放跳转 */
function resolveFrom(raw: string | null): string {
  return typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//')
    ? raw
    : '/';
}

interface LoginFormValues {
  username: string;
  password: string;
}

/** 默认租户解析：已存值仍在列表内则沿用，否则首项（纯函数——同步派生，无 setState） */
function resolveInitialTenantId(
  tenants: TenantRespVO[] | undefined,
): number | undefined {
  if (!tenants?.length) {
    return undefined;
  }
  const stored = localStorage.getItem(TENANT_ID_KEY);
  const storedInList = tenants.some((item) => String(item.id) === stored);
  return storedInList ? Number(stored) : tenants.at(0)?.id;
}

export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);

  // 大字主张按强调词切分渲染（"据"字走品牌蓝强调；无强调词时整句渲染）。
  // indexOf 定位法（split 法会为每段重复追加 accent——走查场景①发现修复）：
  // 只切第一个匹配点，三段 [前文, 强调词, 后文] 顺序渲染。
  const slogan = t('brand.slogan');
  const accent = t('brand.sloganAccent');
  const accentIdx = slogan.indexOf(accent);
  const sloganParts: string[] =
    accentIdx >= 0 && accent
      ? [
          slogan.slice(0, accentIdx),
          accent,
          slogan.slice(accentIdx + accent.length),
        ]
      : [slogan];

  const from = resolveFrom(searchParams.get('from'));
  const expired = searchParams.get('reason') === 'expired';

  // 租户下拉：simple-list 匿名端点（@PermitAll+@TenantIgnore），SWR 承载非分页数据（T4 数据分工）
  // 契约类型 required 含全字段——上游 @Schema 双标噪声（T19 已登记同型），运行时仅填 id/name
  const { data: tenants } = useSwr<TenantRespVO[]>(
    '/system/tenant/simple-list',
  );

  // 受控租户选择：已存值在列表内则沿用（换账号/重进登录页沿用上次租户），否则默认首项
  // 走查实证修正：非受控 Select + Form.Item initialValue 的默认选中不触发 onChange，
  // tenantId 从不落 localStorage——不碰下拉直接登录必 400（走查场景②发现）。
  // 派生（stored 优先）+ 选择（用户点击）两路径都落 localStorage（client.ts 注入 tenant-id 头的数据源）
  const [selectedTenantId, setSelectedTenantId] = useState<number | undefined>(
    undefined,
  );

  const tenantId =
    selectedTenantId ?? resolveInitialTenantId(tenants) ?? undefined;

  const persistTenant = (id: number) => {
    localStorage.setItem(TENANT_ID_KEY, String(id));
    setSelectedTenantId(id);
  };

  // 默认选中项即时持久化（租户列表到达/无已存值时——用户不碰下拉直接登录 tenant-id 头也有值）
  useEffect(() => {
    if (tenantId !== undefined) {
      localStorage.setItem(TENANT_ID_KEY, String(tenantId));
    }
  }, [tenantId]);

  const tenantOptions = (tenants ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));

  const handleFinish = async (values: LoginFormValues) => {
    if (submitting) {
      return; // 防双提交（芋道 loginPending 同型）：Enter 与点击并发只触发一次
    }
    setSubmitting(true);
    try {
      // 契约 required 含 captchaVerification/social*（上游 @Schema 噪声，T19 已登记同家族）——
      // 实际后端仅默认组校验 username/password（captchaVerification @NotEmpty 带
      // CodeEnableGroup 分组不触发）；social* 不发送时 @AssertTrue 因 socialType==null 恒过，
      // 发送 socialType 而缺 socialCode/socialState 才会校验失败——故绝不发送 social*
      const resp = await request<AuthLoginRespVO>('/system/auth/login', {
        method: 'POST',
        body: {
          username: values.username,
          password: values.password,
        } as AuthLoginReqVO,
      });
      localStorage.setItem(TOKEN_KEYS.access, resp.accessToken);
      localStorage.setItem(TOKEN_KEYS.refresh, resp.refreshToken);
      // replace：登录页从历史栈消失，后退不回登录页（react-router 官方模式）
      navigate(from, { replace: true });
    } catch {
      // 错误 toast 已由 client 层统一呈现（FR-009）；catch 防未处理 rejection。
      // 失败不清空表单（antd Form 默认保留输入——FR-001 场景 2）
    } finally {
      setSubmitting(false);
    }
  };

  return (
    // 002 T009：整页包锁浅色嵌套 ConfigProvider（antd 嵌套主题陷阱——走查深色
    // 场景实测发现：组件体内 useToken 读的是**外层** Provider context，嵌套
    // Provider 只包 JSX 输出不包组件本身。正解：视图 JSX 移入 LoginView 子组件
    // （Provider 内渲染），useToken 在子组件内读浅色 token）。
    // inherit:false + seed + defaultAlgorithm：从 seed 重派生浅色梯度，
    // 登录页是品牌门面不随主题翻转（2026-12-23 拍板）。
    <ConfigProvider
      theme={{
        inherit: false,
        token: themeSeed,
        algorithm: theme.defaultAlgorithm,
      }}
    >
      <LoginView
        sloganParts={sloganParts}
        accent={accent}
        expired={expired}
        tenantId={tenantId}
        tenantOptions={tenantOptions}
        onTenantChange={persistTenant}
        submitting={submitting}
        onFinish={handleFinish}
      />
    </ConfigProvider>
  );
}

interface LoginViewProps {
  sloganParts: string[];
  accent: string;
  expired: boolean;
  tenantId: number | undefined;
  tenantOptions: { value: number; label: string }[];
  onTenantChange: (id: number) => void;
  submitting: boolean;
  onFinish: (values: LoginFormValues) => void;
}

/** 002 T009：登录页视图（嵌套浅色 Provider 内渲染——useToken 恒浅色） */
function LoginView({
  sloganParts,
  accent,
  expired,
  tenantId,
  tenantOptions,
  onTenantChange,
  submitting,
  onFinish,
}: LoginViewProps) {
  const { t } = useTranslation();
  const { token } = theme.useToken();

  return (
    <>
      {/* 一体画布背景层（fixed，装饰性 pointer-events:none） */}
      <div className="login-canvas">
        <div className="login-canvas-glow" />
        <div className="login-canvas-grid" />
      </div>
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'stretch',
        }}
      >
        {/* 左品牌叙事区 58%（v8 布局；900px 以下经 global.css 媒体查询隐藏） */}
        <div
          className="login-brand"
          style={{
            flex: '0 0 58%',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '48px 52px 36px',
            color: token.colorText,
          }}
        >
          {/* 品牌头：渐变 logo + 系统名 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: `linear-gradient(135deg, ${token.colorPrimary} 0%, ${token.colorPrimaryActive} 100%)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'rgba(22, 119, 255, 0.35) 0px 6px 16px -6px',
              }}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"
                  fill={token.colorTextLightSolid}
                />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>
                {t('brand.name')}
              </div>
              <div
                style={{
                  fontSize: 9.5,
                  color: token.colorTextTertiary,
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  marginTop: 2,
                }}
              >
                {t('brand.nameEn')}
              </div>
            </div>
          </div>

          {/* 中部：大字主张 + 副语 + 能力清单 */}
          <div style={{ maxWidth: 470 }}>
            <h1
              style={{
                fontSize: 36,
                fontWeight: 300,
                lineHeight: 1.34,
                margin: 0,
                color: token.colorText,
              }}
            >
              {sloganParts.map((part, i) => (
                <span key={i}>
                  {part === accent ? (
                    <em
                      style={{
                        fontStyle: 'normal',
                        color: token.colorPrimaryActive,
                      }}
                    >
                      {part}
                    </em>
                  ) : (
                    part
                  )}
                </span>
              ))}
            </h1>
            <p
              style={{
                marginTop: 16,
                fontSize: 13.5,
                fontWeight: 300,
                color: token.colorTextSecondary,
                lineHeight: 1.75,
              }}
            >
              {t('brand.tagline')}
            </p>
            <div
              style={{
                width: 44,
                height: 2,
                borderRadius: 1,
                marginTop: 28,
                background: `linear-gradient(90deg, ${token.colorPrimary}, rgba(22, 119, 255, 0))`,
              }}
            />
            <ul
              style={{
                marginTop: 26,
                listStyle: 'none',
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 15,
              }}
            >
              {(
                [
                  'brand.pointVersioned',
                  'brand.pointIsolated',
                  'brand.pointStandard',
                ] as const
              ).map((key) => (
                <li
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    fontSize: 13.5,
                    color: token.colorText,
                    lineHeight: 1.5,
                  }}
                >
                  <span
                    style={{
                      width: 19,
                      height: 19,
                      borderRadius: '50%',
                      flex: 'none',
                      marginTop: 1,
                      background: 'rgba(22, 119, 255, 0.10)',
                      border: '1px solid rgba(22, 119, 255, 0.30)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={token.colorPrimaryActive}
                      strokeWidth="3"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 底部标语条 */}
          <div
            style={{
              fontSize: 11.5,
              color: token.colorTextQuaternary,
              letterSpacing: '0.03em',
            }}
          >
            {t('brand.foot')}
          </div>
        </div>

        {/* 右表单区 42%：Stripe 工艺登录卡（垂直居中）。
            浅色锁定见外层 ConfigProvider 注释。
            .login-form-area 类承载 900px 断点规则（复审 P1-1 修复：
            左列隐藏后右列须接管全宽并水平居中，否则卡偏左 252px） */}
        <div
          className="login-form-area"
          style={{
            flex: '0 0 42%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          <div
            style={{
              width: 396,
              maxWidth: 'calc(100vw - 40px)',
              background: token.colorBgContainer,
              border: `1px solid ${token.colorBorderSecondary}`,
              borderRadius: 10,
              padding: '36px 36px 30px',
              boxShadow:
                'rgba(50, 50, 93, 0.25) 0px 30px 45px -30px, rgba(0, 0, 0, 0.10) 0px 18px 36px -18px',
            }}
          >
            <h2
              style={{
                fontSize: 27,
                fontWeight: 300,
                color: token.colorText,
                margin: 0,
                letterSpacing: '-0.015em',
                lineHeight: 1.2,
              }}
            >
              {t('login.welcome')}
            </h2>
            <p
              style={{
                marginTop: 7,
                fontSize: 13,
                fontWeight: 300,
                color: token.colorTextSecondary,
              }}
            >
              {t('login.subtitle')}
            </p>
            {expired && (
              <Alert
                type="warning"
                showIcon
                message={t('login.expiredTip')}
                style={{ marginTop: 12 }}
              />
            )}
            <Form<LoginFormValues> onFinish={onFinish} layout="vertical">
              <Form.Item label={t('login.tenant')}>
                <Select
                  value={tenantId}
                  options={tenantOptions}
                  onChange={onTenantChange}
                  placeholder={t('login.tenant')}
                />
              </Form.Item>
              <Form.Item
                name="username"
                label={t('login.username')}
                rules={[
                  { required: true, message: t('login.usernameRequired') },
                  {
                    pattern: /^[a-zA-Z0-9]{4,30}$/,
                    message: t('login.usernamePattern'),
                  },
                ]}
              >
                <Input autoComplete="username" />
              </Form.Item>
              <Form.Item
                name="password"
                label={t('login.password')}
                rules={[
                  { required: true, message: t('login.passwordRequired') },
                  {
                    min: 4,
                    max: 16,
                    message: t('login.passwordLength'),
                  },
                ]}
              >
                <Input.Password autoComplete="current-password" />
              </Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                loading={submitting}
                disabled={submitting}
              >
                {t('login.submit')}
              </Button>
            </Form>
            <div
              style={{
                marginTop: 24,
                paddingTop: 18,
                borderTop: `1px solid ${token.colorSplit}`,
                fontSize: 12,
                color: token.colorTextTertiary,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke={token.colorTextQuaternary}
                strokeWidth="2"
              >
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </svg>
              {t('login.securityNote')}
            </div>
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: 26,
              fontSize: 11.5,
              color: token.colorTextQuaternary,
              letterSpacing: '0.03em',
            }}
          >
            {t('brand.foot')}
          </div>
        </div>
      </div>
      {/* 颗粒纹理收尾层 */}
      <div className="login-canvas-grain" />
    </>
  );
}
