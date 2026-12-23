// 001 T4：en 资源——镜像 typeof zh 的键结构（缺 key/多 key 编译红，防两语言键漂移）
import type zh from './zh';

// DeepMutable：剥离 as const 的 readonly 与字面量类型（值本身可不同语言），保留键形状
type DeepMutable<T> = {
  -readonly [K in keyof T]: T[K] extends string ? string : DeepMutable<T[K]>;
};

const en: DeepMutable<typeof zh> = {
  app: {
    name: 'Nutrition Analysis System',
  },
  notImplemented: {
    title: 'This admin panel is not implemented',
  },
  common: {
    toggleLanguage: 'Switch language',
    backToHome: 'Back to home',
    skipToContent: 'Skip to main content',
  },
  layout: {
    logout: 'Sign out',
    toggleTheme: 'Toggle theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'Follow system',
  },
  login: {
    title: 'Sign in',
    tenant: 'Tenant',
    username: 'Username',
    password: 'Password',
    submit: 'Sign in',
    expiredTip: 'Your session has expired, please sign in again',
    usernameRequired: 'Please input your username',
    usernamePattern: 'Username must be 4-30 letters or digits',
    passwordRequired: 'Please input your password',
    passwordLength: 'Password must be 4-16 characters',
  },
  pageHeader: {
    system: 'System Management',
    user: 'User Management',
    role: 'Role Management',
    dept: 'Department Management',
    tenant: 'Tenant Management',
    tenantList: 'Tenant List',
    tenantPackage: 'Tenant Package',
  },
  workbench: {
    title: 'Workbench',
    placeholder:
      'Workbench content will be added as business features are built',
  },
};

export default en;
