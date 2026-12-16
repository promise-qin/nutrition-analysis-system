import { Typography } from 'antd';

// 001 T3：未映射 path 占位页（plan 有意决策——001 范围固定五管理面，
// 种子菜单中 menu/post/dict/log 等存量菜单点击落到此页；T7-T10 逐个替换为真页面）
export function Component() {
  return (
    <Typography.Title level={3} style={{ margin: 24 }}>
      此管理面未实现
    </Typography.Title>
  );
}
