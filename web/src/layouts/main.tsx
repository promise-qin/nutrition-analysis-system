import {
  Avatar,
  Button,
  Dropdown,
  Layout,
  Menu,
  Typography,
  theme,
} from 'antd';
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
import { useEffect, useState } from 'react';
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
// 顶栏成熟范式改造（2026-12-23 讨论定案，用户拍板四项）：左侧品牌区
// （渐变方标+系统名/英文名——登录页 v8 同源品牌标缩微版，t('brand.*') 既有键）；
// 右侧全屏/语言/主题独立小按钮+用户菜单最右（vben 源码同款"用户下拉永远
// 垫底"原则）；用户区从昵称+登出裸按钮改 Avatar 下拉（popupRender 身份卡
// ——antd 6 正确 API，dropdownRender 已废弃 7.0 移除；vben 双头像模式缩微版：
// 触发 28px/身份卡 36px；菜单=个人中心/偏好设置[not-implemented 占位路由]+
// divider+登出 danger 尾部，结构对齐 ant-design-pro 官方 AvatarDropdown）；
// 顶栏 sticky 固定+Sider 同步 sticky 防脱节（长页滚动侧栏菜单与顶栏齐动）；
// 全屏走浏览器原生 Fullscreen API（零新依赖——不引 screenfull，B 端 Chrome/Edge
// 场景足够）。触发器维持 Sider 自带 trigger（用户明示不动）；面包屑留页内
// （后续页面内布局批次讨论）。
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

  // 复审 P3-1：顶栏高度唯一事实源（theme token Layout.headerHeight——
  // tokens.ts 56 定义），Sider sticky 联动消费
  const headerHeight = token.Layout?.headerHeight ?? 56;

  // 顶栏成熟范式：全屏双态（fullscreenchange 事件感知——含 Esc 退出场景）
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

  // 用户菜单（结构对齐 ant-design-pro 官方 AvatarDropdown：设置项+divider+
  // 登出 danger 尾部；profile/preferences 为 not-implemented 占位路由——
  // 004+ 有真页面时替换，等价于工作台占位同款处理）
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

  // 品牌标（登录页 v8 同源：渐变底+十字营养标 path——token 驱动色，零 hex；
  // 复审 P3-2 修正：单调用点去参数化——30px 常量即登录页品牌标缩微规格）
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
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingInline: 24,
          gap: 16,
          background: token.colorBgContainer,
          color: token.colorText,
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
          // 顶栏成熟范式：sticky 常驻（长列表页滚动后操作区可达——
          // Salt/zeroheight 判据）；zIndex 10 低于 Dropdown 弹层 1050，
          // 下拉面板正常覆盖顶栏
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        {/* 左侧：品牌区（用户拍板——只放品牌，触发器不动/面包屑留页内） */}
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
                // 根因修复：antd Header 样式 lineHeight=headerHeight(56px) 会被
                // 子文本继承（计算值继承）——双行文本行盒 2×56=112px 溢出 56px
                // 头高。Header 内自绘文本一律显式 lineHeight（纪律见 DESIGN.md Do's）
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
                lineHeight: '14px', // 同上：截断 56px 继承
              }}
            >
              {t('brand.nameEn')}
            </div>
          </div>
        </div>
        {/* 右侧：全屏/语言/主题独立小按钮+用户菜单最右（vben 垫底原则） */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
                {/* 身份卡（vben 双头像模式缩微版：触发 28px/面板 36px） */}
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
                        // 弹层挂在 body 门户层非 Header 内——不受 56px 继承影响，
                        // 但显式声明保持纪律一致（弹层若改挂 header 容器即受保护）
                        lineHeight: '20px',
                      }}
                    >
                      {nickname || t('layout.userRole')}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: token.colorTextTertiary,
                        lineHeight: '17px', // 同上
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
              {/* Typography.Text 虽是 antd 组件自带行高语义，但 13px 文本在
                  56px 继承环境下行盒仍取继承值——显式截断（单行侥幸居中
                  是巧合不是保护，换行即溢出） */}
              <Typography.Text style={{ fontSize: 13, lineHeight: '18px' }}>
                {nickname}
              </Typography.Text>
              <DownOutlined
                style={{
                  fontSize: 10,
                  color: token.colorTextTertiary,
                  lineHeight: '14px', // 图标同受继承——统一显式
                }}
              />
            </div>
          </Dropdown>
        </div>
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
            // 顶栏成熟范式：Sider 同步 sticky（顶栏常驻后侧栏菜单不脱节——
            // 只约束 max 高度，自身内容超出时菜单区独立滚动）。
            // 复审 P3-1 修正：高度取 Layout.headerHeight token（tokens.ts
            // 唯一事实源）——改 token 时 sticky 联动，不再双处硬编码
            position: 'sticky',
            top: headerHeight,
            maxHeight: `calc(100vh - ${headerHeight}px)`,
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
