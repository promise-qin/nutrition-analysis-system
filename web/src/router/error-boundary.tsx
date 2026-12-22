import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button, Result, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

// 001 T3：根错误边界（官方三分支：error response（404 等）/ Error 实例 / 未知值）
// 独立文件——router/index.tsx 混合导出组件与非组件会被 react-refresh/only-export-components 拦
// 002 T002：JSX 文本子节点 t() 化（i18next no-literal-string 首次拦截的存量漏文案）
export function RootErrorBoundary() {
  const error = useRouteError();
  const { t } = useTranslation();
  if (isRouteErrorResponse(error)) {
    const is404 = error.status === 404;
    return (
      <Result
        status={is404 ? '404' : 'error'}
        title={is404 ? '页面不存在' : `请求失败（${error.status}）`}
        extra={
          <Button type="primary" onClick={() => window.location.assign('/')}>
            {t('common.backToHome')}
          </Button>
        }
      />
    );
  }
  const message = error instanceof Error ? error.message : '未知错误';
  return (
    <Result
      status="error"
      title="页面出现异常"
      extra={<Typography.Text type="secondary">{message}</Typography.Text>}
    />
  );
}
