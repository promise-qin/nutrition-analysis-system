import { Button, Space, Typography } from 'antd';

const { Title, Paragraph } = Typography;

// 骨架页：验证 antd 6 + React 18 + TS 编译链真实可用（T8 verify 载体）
// 业务页面从切片起建；契约类型由 src/api/index.ts 锚点引用（T9 已接入）
export default function App() {
  return (
    <Space direction="vertical" style={{ padding: 24 }}>
      <Title level={3}>膳食营养分析系统</Title>
      <Paragraph type="secondary">
        000-scaffolding 前端骨架（Vite + React 18 + TypeScript + antd 6 +
        ProComponents）
      </Paragraph>
      <Button type="primary">骨架自检</Button>
    </Space>
  );
}
