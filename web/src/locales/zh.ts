// 001 T4：zh 源语言资源（官方口径：源语言定义存在什么，其他语言是它的翻译）。
// en.ts 以 typeof zh 镜像强制键一致；i18next.d.ts 以此注册 t() 键类型。
const zh = {
  // 002 T008：app.name——document.title 系统名后缀（use-document-title 消费）
  app: {
    name: '膳食营养分析系统',
  },
  notImplemented: {
    title: '此管理面未实现',
  },
  common: {
    toggleLanguage: '切换语言',
    backToHome: '回首页',
    skipToContent: '跳到主要内容',
  },
  layout: {
    logout: '登出',
    toggleTheme: '切换主题',
    themeLight: '浅色',
    themeDark: '深色',
    themeSystem: '跟随系统',
    // 顶栏成熟范式改造（2026-12-23）：全屏双态/用户菜单/身份卡副行
    fullscreen: '全屏',
    fullscreenExit: '退出全屏',
    profile: '个人中心',
    preferences: '偏好设置',
    userRole: '系统用户',
  },
  // 布局壳迁移 ProLayout（2026-12-25）：SettingDrawer 官方面板为内置中文文案
  // （umi locale 自动探测），此处仅承载水印兜底文案与抽屉入口等自绘部分
  setting: {
    drawerTitle: '外观设置',
  },
  // 002 T009：品牌区键组（plan D15 三键组之一——v8 定稿形态：
  // slogan 走大字主张，tagline 为副语，slogan 兼作底部标语）
  brand: {
    name: '膳食营养分析系统',
    nameEn: 'Nutrition Analysis System',
    slogan: '让每一次膳食决策都有据可依',
    sloganAccent: '据',
    tagline:
      '面向临床营养与机构膳食的专业分析平台——筛查、评估、干预、随访的完整闭环。',
    foot: '数据可复现 · 口径可追溯 · 合规审计留痕',
    pointVersioned: '数据口径版本化——每一份报告可复现、可追溯',
    pointIsolated: '多租户数据隔离——机构边界清晰，审计全程留痕',
    pointStandard: '口径统一——DRIs 与食物成分表全机构一个标准',
  },
  login: {
    // title 键已随旧 Card 形态移除清理（PR 118 复审 P3-1——零消费孤儿键）
    welcome: '欢迎回来',
    subtitle: '登录以继续您的评估与干预工作',
    tenant: '租户',
    username: '账号',
    password: '密码',
    submit: '登录',
    expiredTip: '登录已过期，请重新登录',
    usernameRequired: '请输入账号',
    usernamePattern: '账号为 4-30 位字母或数字',
    passwordRequired: '请输入密码',
    passwordLength: '密码为 4-16 位',
    securityNote: '企业级数据隔离 · 审计全程留痕',
  },
  pageHeader: {
    system: '系统管理',
    user: '用户管理',
    role: '角色管理',
    dept: '部门管理',
    tenant: '租户管理',
    tenantList: '租户列表',
    tenantPackage: '租户套餐',
  },
  workbench: {
    title: '工作台',
    placeholder: '工作台内容将随业务功能开发逐步呈现',
  },
} as const;

export default zh;
