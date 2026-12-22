import { Empty, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { AppPageContainer } from '../layouts/app-page-container';

// 002 T006：工作台占位页（FR-015 决议 2 口径）——定位为角色工作台，
// 骨架先行：AppPageContainer 统一页头+面包屑，内容为空态说明，
// 实际内容形态随业务功能开发讨论（侧栏保持"系统管理"单一模块）。
export function Component() {
  const { t } = useTranslation();

  return (
    <AppPageContainer>
      <Empty
        description={
          <Typography.Text type="secondary">
            {t('workbench.placeholder')}
          </Typography.Text>
        }
      />
    </AppPageContainer>
  );
}
