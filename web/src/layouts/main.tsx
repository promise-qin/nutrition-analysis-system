import { Outlet } from 'react-router';

// 001 T3：主布局最小形态（pathless layout route 的组件侧——<Outlet/> 承载子路由；
// T6 填充菜单树/顶栏/主题与语言切换；本任务不预写布局框架——Simplicity First）
export function Component() {
  return <Outlet />;
}
