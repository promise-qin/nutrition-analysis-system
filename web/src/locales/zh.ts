// 001 T4：zh 源语言资源（官方口径：源语言定义存在什么，其他语言是它的翻译）。
// en.ts 以 typeof zh 镜像强制键一致；i18next.d.ts 以此注册 t() 键类型。
const zh = {
  notImplemented: {
    title: '此管理面未实现',
  },
  common: {
    toggleLanguage: '切换语言',
  },
} as const;

export default zh;
