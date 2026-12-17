import { Layout, Typography } from 'antd';
import { Outlet } from 'react-router';
import useSwr from 'swr';
import type { AuthPermissionInfoRespVO } from '../api';

// 001 T3：主布局最小形态（pathless layout route 的组件侧——<Outlet/> 承载子路由）。
// 001 T5：最小顶栏落位（用户拍板——提前显示用户信息使 T5 verify 按字面可验收）；
// 菜单树/登出/主题与语言切换仍归 T6。
// 数据：get-permission-info 经 SWR（T4 数据分工——非分页数据 SWR 承载）。
export function Component() {
  const { data: permissionInfo } = useSwr<AuthPermissionInfoRespVO>(
    '/system/auth/get-permission-info',
  );

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingInline: 24,
        }}
      >
        <Typography.Text style={{ color: '#fff' }}>
          {permissionInfo?.user?.nickname ?? ''}
        </Typography.Text>
      </Layout.Header>
      <Layout.Content>
        <Outlet />
      </Layout.Content>
    </Layout>
  );
}
