import { Button, Layout, Menu, Space, Typography } from 'antd';
import {
  BgColorsOutlined,
  LogoutOutlined,
  TranslationOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate } from 'react-router';
import { useAuth } from '../hooks/use-auth';
import { useLocale } from '../hooks/use-locale';
import { filterMenuTree, toMenuItems } from './menu';

// 001 T3：主布局（pathless layout route 的组件侧——<Outlet/> 承载子路由）。
// 001 T5：最小顶栏落位（用户拍板——nickname 提前使 T5 verify 按字面可验收）。
// 001 T6：完整主布局——Sider 菜单（白名单交集过滤，见 menu.tsx 注释）+ 顶栏四件套
// （用户信息/语言切换/主题按钮[disabled 占位——深色模式机制归 T11]/登出）。
// 数据：get-permission-info 经 SWR（T4 数据分工——非分页数据 SWR 承载）。
export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { permissionInfo, logout } = useAuth();
  const { locale, changeLocale } = useLocale();

  const menuItems = toMenuItems(filterMenuTree(permissionInfo?.menus));

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingInline: 24,
          gap: 16,
        }}
      >
        <Space>
          <Typography.Text style={{ color: '#fff' }}>
            {permissionInfo?.user?.nickname ?? ''}
          </Typography.Text>
          <Button
            size="small"
            ghost
            icon={<TranslationOutlined />}
            onClick={() => changeLocale(locale === 'zh' ? 'en' : 'zh')}
            title={t('common.toggleLanguage')}
          />
          {/* 主题切换 disabled 占位——深色模式（algorithm/持久化/系统偏好）归 T11 */}
          <Button
            size="small"
            ghost
            disabled
            icon={<BgColorsOutlined />}
            title={t('layout.toggleTheme')}
          />
          <Button
            size="small"
            ghost
            danger
            icon={<LogoutOutlined />}
            onClick={() => void logout()}
          >
            {t('layout.logout')}
          </Button>
        </Space>
      </Layout.Header>
      <Layout hasSider>
        <Layout.Sider width={200}>
          <Menu
            mode="inline"
            style={{ height: '100%', borderInlineEnd: 'none' }}
            items={menuItems}
            onClick={({ key }) => navigate(String(key))}
          />
        </Layout.Sider>
        <Layout.Content>
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
