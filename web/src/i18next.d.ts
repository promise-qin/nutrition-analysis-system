// 001 T4：t() 键类型增强（i18next 官方 TypeScript by-hand 模式）
// 注册后 t() 错 key 编译红 + IDE 键补全；zh 为源语言，en 由 typeof zh 镜像保证一致。
import type zh from './locales/zh';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: typeof zh;
    };
  }
}
