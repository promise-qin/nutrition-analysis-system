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
  },
  login: {
    title: '登录',
    tenant: '租户',
    username: '账号',
    password: '密码',
    submit: '登录',
    expiredTip: '登录已过期，请重新登录',
    usernameRequired: '请输入账号',
    usernamePattern: '账号为 4-30 位字母或数字',
    passwordRequired: '请输入密码',
    passwordLength: '密码为 4-16 位',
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
