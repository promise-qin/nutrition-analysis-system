import { Button, Space, Typography } from 'antd';

const { Title, Paragraph } = Typography;

// 骨架页：验证 antd 6 + React 18 + TS 编译链真实可用（T8 verify 载体）
// 业务页面从切片起建；此页 T9 接入生成类型后由 src/api/index.ts re-export 锚点替换
export default function App() {
  return (
    <Space direction="vertical" style={{ padding: 24 }}>
      <Title level={3}>膳食营养分析系统</Title>
      <Paragraph type="secondary">
        000-scaffolding 前端骨架（Vite + React 18 + TypeScript + antd 6 + ProComponents）
      </Paragraph>
      <Button type="primary">骨架自检</Button>
    </Space>
  );
}
