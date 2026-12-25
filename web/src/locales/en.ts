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
    // Header mature-pattern redesign (2026-12-23): fullscreen toggle / user
    // menu / identity card subtitle
    fullscreen: 'Fullscreen',
    fullscreenExit: 'Exit fullscreen',
    profile: 'Profile',
    preferences: 'Preferences',
    userRole: 'System user',
  },
  // ProLayout migration (2026-12-25): SettingDrawer ships built-in locale
  // copy; only self-drawn parts (watermark fallback / drawer entry) live here
  setting: {
    drawerTitle: 'Appearance settings',
  },
  // 002 T009: brand block keys (v8 final: slogan as display headline,
  // tagline as deck, slogan reused as footer strip)
  brand: {
    name: 'Nutrition Analysis System',
    nameEn: 'Nutrition Analysis System',
    slogan: 'Evidence behind every dietary decision',
    // 复审 P2-1 修复：句首大写与 slogan 一致（indexOf 大小写敏感，
    // 小写 'evidence' 匹配不上致强调机制静默失效）
    sloganAccent: 'Evidence',
    tagline:
      'A professional analytics platform for clinical nutrition and institutional catering — screening, assessment, intervention, and follow-up in one closed loop.',
    foot: 'Reproducible data · Traceable standards · Audit-ready',
    pointVersioned:
      'Versioned data standards — every report is reproducible and traceable',
    pointIsolated:
      'Multi-tenant isolation — clear institutional boundaries, full audit trails',
    pointStandard:
      'Unified standards — one DRIs and food-composition benchmark across your organization',
  },
  login: {
    // title key removed with legacy Card form (PR 118 review P3-1)
    welcome: 'Welcome back',
    subtitle: 'Sign in to continue your assessment and intervention work',
    tenant: 'Tenant',
    username: 'Username',
    password: 'Password',
    submit: 'Sign in',
    expiredTip: 'Your session has expired, please sign in again',
    usernameRequired: 'Please input your username',
    usernamePattern: 'Username must be 4-30 letters or digits',
    passwordRequired: 'Please input your password',
    passwordLength: 'Password must be 4-16 characters',
    securityNote: 'Enterprise data isolation · Full audit trails',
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
