import { Avatar, Button, Dropdown, Typography, theme } from 'antd';
import type { MenuProps } from 'antd';
import {
  BgColorsOutlined,
  DownOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
  LogoutOutlined,
  SettingOutlined,
  TranslationOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { ProLayout, SettingDrawer } from '@ant-design/pro-components';
import type { MenuDataItem, ProSettings } from '@ant-design/pro-components';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useNavigate } from 'react-router';
import { useAuth } from '../hooks/use-auth';
import { useLocale } from '../hooks/use-locale';
import { useTheme } from '../hooks/use-theme';
import { useAppearance, COLOR_LIST } from '../hooks/use-appearance';
import { useDocumentTitle } from '../hooks/use-document-title';
import { filterMenuTree, ICON_MAP } from './menu';
import type { ThemePreference } from '../theme';

// 001 T3-T6 / 002 T006b-T008 / 顶栏成熟范式（PR 123）：历史壳为 antd Layout
// 手写（Header/Sider/Menu），本文件全部能力与资产已由以下批次沉淀——菜单白名单
// 过滤（menu.tsx）、三态主题、Sider 折叠持久化、品牌区/用户下拉/全屏、skip-link。
// 布局壳迁移 ProLayout（2026-12-25 用户拍板路线 A）：手写壳整体替换为官方
// ProLayout 标准件（pro-components v3，002 PageContainer 同门），外观能力
// 全走官方成品——SettingDrawer 设置面板（navTheme/layout/contentWidth/
// fixedHeader/fixSiderbar/colorPrimary/colorWeak 全开，用户拍板芋道式）+
// LayoutToken 深度自定义 + ProLayout 自带 waterMarkProps 水印 + 移动端
// 汉堡菜单（手写壳时代没有）。PR 123 资产平移：品牌区→headerTitleRender、
// 全屏/语言/主题按钮→actionsRender、用户下拉（身份卡+登出）→actionsRender
// 尾部（vben 垫底原则维持）。菜单数据继续 menu.tsx 纯函数供给（零改动），
// menuItemRender 自定义渲染接管导航（react-router 7 语义归 router——001 T3
// 架构决策不变）。深浅色仍由 theme store 独占（SettingDrawer 的 navTheme
// 桥接到 changeTheme，不双写）。色弱为 ProLayout 全局滤镜实现（官方成品，
// 零自研）。主色经 appearance store → app-root ConfigProvider seed 派生。
/** Sider 折叠状态 localStorage 键（沿用 002 T007——迁移不换键，用户折叠习惯保留） */
const SIDER_COLLAPSED_KEY = 'sider-collapsed';

export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { permissionInfo, logout } = useAuth();
  const { locale, changeLocale } = useLocale();
  const { preference, changeTheme } = useTheme();
  const { appearance, setAppearance } = useAppearance();
  const { token } = theme.useToken();
  // 002 T008：document.title 路由联动（useMatches handle.titleKey——WCAG 2.4.2）
  useDocumentTitle();

  // 002 T007：受控折叠状态（沿用 localStorage 持久化——ProLayout 同名受控语义）
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(SIDER_COLLAPSED_KEY) === 'true',
  );

  // 顶栏成熟范式（PR 123 平移）：全屏双态（fullscreenchange 事件感知——含 Esc 退出）
  const [isFullscreen, setIsFullscreen] = useState(() =>
    Boolean(document.fullscreenElement),
  );
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen();
  };

  // 三态菜单（antd Dropdown 官方"菜单可选选择"模式：selectable + selectedKeys）
  const themeMenuItems: MenuProps['items'] = [
    { key: 'light', label: t('layout.themeLight') },
    { key: 'dark', label: t('layout.themeDark') },
    { key: 'system', label: t('layout.themeSystem') },
  ];

  // 用户菜单（PR 123 资产平移：设置项+divider+登出 danger 尾部；profile/
  // preferences 为 not-implemented 占位路由——004+ 有真页面时替换）
  const nickname = permissionInfo?.user?.nickname ?? '';
  const avatarChar = nickname.slice(0, 1) || '·';
  const userMenuItems: MenuProps['items'] = [
    { key: 'profile', icon: <UserOutlined />, label: t('layout.profile') },
    {
      key: 'preferences',
      icon: <SettingOutlined />,
      label: t('layout.preferences'),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: t('layout.logout'),
      danger: true,
    },
  ];
  const onUserMenuClick: MenuProps['onClick'] = ({ key }) => {
    if (key === 'logout') {
      // 001 SC-004 已验收语义：登出直接执行（antd-pro 同款不拦截）
      void logout();
      return;
    }
    navigate(`/${key}`);
  };

  // 品牌标（PR 123 资产平移——登录页 v8 同源：渐变底+十字营养标，token 驱动色零 hex）
  const brandMark = (
    <div
      style={{
        width: 30,
        height: 30,
        borderRadius: 7,
        background: `linear-gradient(135deg, ${token.colorPrimary} 0%, ${token.colorPrimaryActive} 100%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={16} height={16} viewBox="0 0 24 24" fill="none">
        <path
          d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"
          fill={token.colorTextLightSolid}
        />
      </svg>
    </div>
  );

  // 品牌区（headerTitleRender 插槽内容——PR 123 双行品牌名平移；ProLayout
  // 无 antd Header 56px 行高继承问题，但显式 lineHeight 纪律保留——DESIGN.md Do's）
  const brandArea = (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        minWidth: 0,
      }}
    >
      {brandMark}
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            lineHeight: '20px',
          }}
        >
          {t('brand.name')}
        </div>
        <div
          style={{
            fontSize: 10,
            color: token.colorTextTertiary,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            lineHeight: '14px',
          }}
        >
          {t('brand.nameEn')}
        </div>
      </div>
    </div>
  );

  // 右侧按钮组（actionsRender 内容——PR 123 三按钮+用户菜单平移，用户菜单最右）
  const headerActions = (
    <>
      <Button
        size="small"
        type="text"
        icon={
          isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />
        }
        onClick={toggleFullscreen}
        title={
          isFullscreen ? t('layout.fullscreenExit') : t('layout.fullscreen')
        }
      />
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
      <Dropdown
        trigger={['click']}
        placement="bottomRight"
        menu={{
          items: userMenuItems,
          onClick: onUserMenuClick,
        }}
        // antd 6：自定义下拉面板用 popupRender（dropdownRender 已废弃，
        // 7.0 移除——官方迁移文档口径）；styles.root 替代 overlayStyle
        popupRender={(menu) => (
          <div>
            {/* 身份卡（PR 123 平移：vben 双头像模式缩微版） */}
            <div
              style={{
                padding: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                borderBottom: `1px solid ${token.colorSplit}`,
              }}
            >
              <Avatar
                size={36}
                style={{ background: token.colorPrimary, flexShrink: 0 }}
              >
                {avatarChar}
              </Avatar>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    lineHeight: '20px',
                  }}
                >
                  {nickname || t('layout.userRole')}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: token.colorTextTertiary,
                    lineHeight: '17px',
                  }}
                >
                  {t('layout.userRole')}
                </div>
              </div>
            </div>
            {menu}
          </div>
        )}
        styles={{ root: { minWidth: 200 } }}
      >
        <div
          className="user-pill"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '4px 10px 4px 6px',
            borderRadius: 9999,
            cursor: 'pointer',
          }}
        >
          <Avatar size={28} style={{ background: token.colorPrimary }}>
            {avatarChar}
          </Avatar>
          <Typography.Text style={{ fontSize: 13, lineHeight: '18px' }}>
            {nickname}
          </Typography.Text>
          <DownOutlined
            style={{
              fontSize: 10,
              color: token.colorTextTertiary,
              lineHeight: '14px',
            }}
          />
        </div>
      </Dropdown>
    </>
  );

  // SettingDrawer 设置项（ProSettings 子集——持久化走 appearance store；
  // navTheme 是深浅色的官方开关，桥接到 theme store 三态而非双写存储）
  const proSettings: ProSettings = {
    layout: appearance.layout,
    contentWidth: appearance.contentWidth,
    fixedHeader: appearance.fixedHeader,
    fixSiderbar: appearance.fixSiderbar,
    colorPrimary: appearance.colorPrimary,
    colorWeak: appearance.colorWeak,
    navTheme: preference === 'dark' ? 'realDark' : 'light',
  };
  const onSettingChange = (settings: ProSettings) => {
    // navTheme → theme store（深浅态唯一事实源）；其余 → appearance store
    if (settings.navTheme !== undefined) {
      changeTheme(settings.navTheme === 'realDark' ? 'dark' : 'light');
    }
    const next = {
      layout: settings.layout,
      contentWidth: settings.contentWidth,
      fixedHeader: settings.fixedHeader,
      fixSiderbar: settings.fixSiderbar,
      colorPrimary: settings.colorPrimary,
      colorWeak: settings.colorWeak,
    };
    // undefined 键自动跳过（Partial 合并语义）
    setAppearance(next);
  };

  // 菜单数据：menu.tsx 纯函数供给（白名单过滤+ICON_MAP 图标映射，零改动核心逻辑）
  // → MenuDataItem 形状（path/name/icon——icon 经 ICON_MAP 静态映射为 ReactNode）
  const menuData: MenuDataItem[] = (
    filterMenuTree(permissionInfo?.menus) as {
      menu: { name: string; icon?: string };
      path: string;
    }[]
  ).map(({ menu, path }) => ({
    path,
    name: menu.name,
    icon:
      menu.icon !== undefined && menu.icon in ICON_MAP
        ? ICON_MAP[menu.icon]
        : undefined,
  }));

  return (
    <>
      {/* 002 T008：skip link——键盘用户跳过重复导航直达主内容（WCAG 2.4.1） */}
      <a className="skip-link" href="#main-content">
        {t('common.skipToContent')}
      </a>
      <ProLayout
        // 受控折叠（002 T007 持久化沿用）
        collapsed={collapsed}
        onCollapse={(next) => {
          setCollapsed(next);
          localStorage.setItem(SIDER_COLLAPSED_KEY, String(next));
        }}
        // 布局设置（appearance store 驱动——SettingDrawer 可调）
        layout={appearance.layout}
        contentWidth={appearance.contentWidth}
        fixedHeader={appearance.fixedHeader}
        fixSiderbar={appearance.fixSiderbar}
        navTheme={preference === 'dark' ? 'realDark' : 'light'}
        // 水印（官方成品——开关走 appearance；内容=用户名，医疗 B 端合规诉求）。
        // waterMarkProps 类型不接受 false——关闭态走空对象（Watermark 内容为空即不渲染）
        waterMarkProps={
          appearance.watermark
            ? {
                content: nickname || t('brand.name'),
                font: { color: token.colorTextTertiary },
              }
            : {}
        }
        // 品牌区插槽（PR 123 资产平移）
        headerTitleRender={() => brandArea}
        // 右侧按钮组插槽（PR 123 资产平移）
        actionsRender={() => [headerActions]}
        // 菜单数据（menu.tsx 纯函数供给——001 T6 白名单过滤零改动）
        menuDataRender={() => menuData}
        // 菜单项自定义渲染：接管导航（react-router 7 语义归 router——001 T3）。
        // a11y：真 href（键盘 Enter 原生可达+语义即导航）+preventDefault 交 router
        // SPA 导航——jsx-a11y anchor-is-valid/click-events-have-key-events 口径
        menuItemRender={(item, dom) => (
          <a
            href={item.path ?? '#'}
            onClick={(e) => {
              e.preventDefault();
              if (item.path) navigate(item.path);
            }}
          >
            {dom}
          </a>
        )}
        // 菜单标题点击（折叠态品牌区点击回首页——官方默认行为接管为 router 导航）
        onMenuHeaderClick={() => navigate('/')}
        title={false}
        logo={false}
        // 002 T006b 全浅色基线桥接：LayoutToken 语义色派生（colorBgContainer 系），
        // 防 ProLayout 默认深色顶栏回退；深浅双主题由 antd algorithm 派生自动成立
        token={{
          header: {
            colorBgHeader: token.colorBgContainer,
            colorHeaderTitle: token.colorText,
            colorTextMenu: token.colorText,
            colorTextMenuSelected: token.colorText,
            colorTextRightActionsItem: token.colorText,
          },
          sider: {
            colorMenuBackground: token.colorBgContainer,
            colorTextMenu: token.colorTextSecondary,
            colorTextMenuTitle: token.colorText,
            colorTextMenuSelected: token.colorText,
          },
          bgLayout: token.colorBgLayout,
        }}
        // 002 T008：主内容锚点（skip-link 目标，tabindex=-1——GOV.UK 口径）
        contentStyle={{ minHeight: '100vh' }}
      >
        {/* main-content 锚点：skip-link 目标落位（ProLayout children 首——
            内容容器内首位，跳过导航后焦点落主区） */}
        <span
          id="main-content"
          tabIndex={-1}
          style={{ position: 'absolute' }}
        />
        <Outlet />
      </ProLayout>
      {/* 官方设置面板（全开——2026-12-25 用户拍板芋道式）：设置项持久化走
          appearance store，navTheme 桥接 theme store */}
      <SettingDrawer
        settings={proSettings}
        onSettingChange={onSettingChange}
        colorList={COLOR_LIST}
        collapse
        hideHintAlert
        hideCopyButton
        disableUrlParams
      />
    </>
  );
}
