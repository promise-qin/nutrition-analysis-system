import { Button, Empty, Space, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../hooks/use-locale';

// 001 T3：未映射 path 占位页（plan 有意决策——001 范围固定五管理面，
// 种子菜单中 menu/post/dict/log 等存量菜单点击落到此页；T7-T10 逐个替换为真页面）
// 001 T4：文案 t() 化（框架层，FR-011）；Empty 作 antd locale 联动走查锚点；
// 临时语言切换按钮（走查载体，用户拍板）——T6 顶栏真按钮落地后移除。
export function Component() {
  const { t } = useTranslation();
  const { locale, changeLocale } = useLocale();

  return (
    <Space direction="vertical" size={16} style={{ margin: 24 }}>
      <Typography.Title level={3}>{t('notImplemented.title')}</Typography.Title>
      <Empty />
      <Button onClick={() => changeLocale(locale === 'zh' ? 'en' : 'zh')}>
        {t('common.toggleLanguage')}
      </Button>
    </Space>
  );
}
