import { Empty, Space, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

// 001 T3：未映射 path 占位页（plan 有意决策——001 范围固定五管理面，
// 种子菜单中 menu/post/dict/log 等存量菜单点击落到此页；T7-T10 逐个替换为真页面）。
// 顶栏成熟范式改造（2026-12-23）：/profile、/preferences 用户菜单占位路由
// 也落本页（004+ 有真页面时替换）。Space orientation 修正：direction 已废弃
// （antd 6 迁移方向）——本页原属低频可达从未走查，新路由使其高频暴露。
export function Component() {
  const { t } = useTranslation();

  return (
    <Space orientation="vertical" size={16} style={{ margin: 24 }}>
      <Typography.Title level={3}>{t('notImplemented.title')}</Typography.Title>
      <Empty />
    </Space>
  );
}
