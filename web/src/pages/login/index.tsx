import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import useSwr from 'swr';
import { TENANT_ID_KEY, TOKEN_KEYS, request } from '../../api/client';
import type { AuthLoginReqVO, AuthLoginRespVO, TenantRespVO } from '../../api';

// 001 T5：登录页（plan C6）——租户下拉（simple-list 匿名拉取）+ 账号密码表单 + from 回跳。
// 无验证码（FR-008：后端 yudao.captcha.enable 本地已关，不发送 captchaVerification）。
// 成熟规范参照：芋道官方 LoginForm（防双提交同步锁/失败不清空表单/站内路径守卫）、
// react-router 官方教程（navigate replace）。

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
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Card title={t('login.title')} style={{ width: 360 }}>
        {expired && (
          <Alert
            type="warning"
            showIcon
            message={t('login.expiredTip')}
            style={{ marginBottom: 16 }}
          />
        )}
        <Form<LoginFormValues> onFinish={handleFinish} layout="vertical">
          <Form.Item label={t('login.tenant')}>
            <Select
              value={tenantId}
              options={tenantOptions}
              onChange={persistTenant}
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
      </Card>
    </div>
  );
}
