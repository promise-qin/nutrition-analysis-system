import { Button, Dropdown, Layout, Menu, Space, Typography, theme } from 'antd';
import type { MenuProps } from 'antd';
import {
  BgColorsOutlined,
  LogoutOutlined,
  TranslationOutlined,
} from '@ant-design/icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate } from 'react-router';
import { useAuth } from '../hooks/use-auth';
import { useLocale } from '../hooks/use-locale';
import { useTheme } from '../hooks/use-theme';
import { useDocumentTitle } from '../hooks/use-document-title';
import { filterMenuTree, toMenuItems } from './menu';
import type { ThemePreference } from '../theme';

// 001 T3：主布局（pathless layout route 的组件侧——<Outlet/> 承载子路由）。
// 001 T5：最小顶栏落位（用户拍板——nickname 提前使 T5 verify 按字面可验收）。
// 001 T6：完整主布局——Sider 菜单（白名单交集过滤，见 menu.tsx 注释）+ 顶栏四件套
// （用户信息/语言切换/主题切换/登出）。
// 001 T11：主题按钮从 disabled 占位转正为三态 Dropdown（浅色/深色/跟随系统，
// 用户拍板 2026-12-18——超 tasks 字面两态口径，恢复跟随系统无需清存储）。
// 002 T006b：顶栏全浅色化（2026-12-22 用户拍板——调研：antd Pro 5/TDesign/
// Soybean/Arco 新派默认全浅色框架）。antd Layout 顶栏默认深藏青底（"顶黑"
// 来自组件默认值）——显式覆写走语义 token：headerBg 取 colorBgContainer
// （浅色派生=白/深色派生=深，双主题自动）；文字 colorText（非深底专用
// colorTextLightSolid 白字）；按钮去 ghost（幽灵态为深底专用写法）；顶栏加
// 细分割线分层（全浅色框架靠边界分层，Soybean 同款手法——token 语义色零 hex）。
// 数据：get-permission-info 经 SWR（T4 数据分工——非分页数据 SWR 承载）。
// 002 T007：Sider 受控折叠——collapsed 受控（antd useControlledState：传即受控）
// + localStorage 'sider-collapsed' 持久化（惰性初始化读，无效值兜底 false——
// theme/index.ts 同款纪律）。不传 breakpoint（antd Pro 官方 FAQ：内置响应式
// 折叠机制会干扰受控语义，纯手动折叠与持久化才不打架）。theme="light" 走
// 官方浅色通道：trigger 底色/文字色派生自 colorBgContainer/colorText（antd 6
// prepareComponentToken 实锚），浅/深双主题自动——与 T006b 顶栏覆写同一语义源。
/** Sider 折叠状态 localStorage 键（非用户可见字符串，i18n 防线不适用） */
const SIDER_COLLAPSED_KEY = 'sider-collapsed';

export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { permissionInfo, logout } = useAuth();
  const { locale, changeLocale } = useLocale();
  const { preference, changeTheme } = useTheme();
  const { token } = theme.useToken();
  // 002 T008：document.title 路由联动（useMatches handle.titleKey——WCAG 2.4.2）
  useDocumentTitle();

  const menuItems = toMenuItems(filterMenuTree(permissionInfo?.menus));

  // 002 T007：受控折叠状态（惰性初始化读 localStorage）
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(SIDER_COLLAPSED_KEY) === 'true',
  );

  // 三态菜单（antd Dropdown 官方"菜单可选选择"模式：selectable + selectedKeys）
  const themeMenuItems: MenuProps['items'] = [
    { key: 'light', label: t('layout.themeLight') },
    { key: 'dark', label: t('layout.themeDark') },
    { key: 'system', label: t('layout.themeSystem') },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* 002 T008：skip link——键盘用户跳过重复导航直达主内容（WCAG 2.4.1
          bypass blocks；GOV.UK 口径：视觉隐藏至 :focus，目标须 tabindex=-1） */}
      <a className="skip-link" href="#main-content">
        {t('common.skipToContent')}
      </a>
      <Layout.Header
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingInline: 24,
          gap: 16,
          background: token.colorBgContainer,
          color: token.colorText,
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <Space>
          <Typography.Text style={{ color: token.colorText }}>
            {permissionInfo?.user?.nickname ?? ''}
          </Typography.Text>
          <Button
            size="small"
            type="text"
            icon={<TranslationOutlined />}
            onClick={() => changeLocale(locale === 'zh' ? 'en' : 'zh')}
            title={t('common.toggleLanguage')}
          />
          <Dropdown
            trigger={['click']}
            menu={{
              selectable: true,
              selectedKeys: [preference],
              items: themeMenuItems,
              onClick: ({ key }) => {
                // 三项字面量固定（themeMenuItems），收窄安全
                changeTheme(key as ThemePreference);
              },
            }}
          >
            <Button
              size="small"
              type="text"
              icon={<BgColorsOutlined />}
              title={t('layout.toggleTheme')}
            />
          </Dropdown>
          <Button
            size="small"
            type="text"
            danger
            icon={<LogoutOutlined />}
            onClick={() => void logout()}
          >
            {t('layout.logout')}
          </Button>
        </Space>
      </Layout.Header>
      <Layout hasSider>
        <Layout.Sider
          collapsible
          collapsed={collapsed}
          onCollapse={(next) => {
            setCollapsed(next);
            localStorage.setItem(SIDER_COLLAPSED_KEY, String(next));
          }}
          theme="light"
          width={200}
          style={{
            background: token.colorBgContainer,
            borderInlineEnd: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Menu
            mode="inline"
            style={{ height: '100%', borderInlineEnd: 'none' }}
            items={menuItems}
            onClick={({ key }) => navigate(String(key))}
          />
        </Layout.Sider>
        <Layout.Content id="main-content" tabIndex={-1}>
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
