import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import i18next from 'eslint-plugin-i18next';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';

// T11：ESLint flat config——create-vite 官方 --eslint 模板形态（2026-12 时点）
// 差异项：globalIgnores 补 src/api/types（openapi-typescript 生成物不入 lint）
// 002 T002：双插件防线——jsx-a11y flatConfigs.recommended 全 error（FR-020 WCAG 交互基线 lint 层；
// eslint 10 peer 经 pnpm-workspace.yaml 精准豁免，规则真实生效以红绿夹具实录为证）
// + i18next flat/recommended（FR-013 i18n 防线，no-literal-string v6 默认仅检 JSX 文本，恰好匹配本仓场景）
export default defineConfig([
  globalIgnores(['dist', 'src/api/types']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
      i18next.configs['flat/recommended'],
      eslintConfigPrettier,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // 002 T002 渐进档（plan D12）：001 存量六目录 warning 不阻断（flat config 级联后声明胜出，
    // 官方 file-pattern override 形态）；存量迁移完成时独立小任务翻转全 error。
    // src/pages 其余（含新增）与全仓其他文件保持 error 档——新页面无法逃过防线
    // jsx-a11y 三规则同降：001 Table 操作列 <a onClick> 范式 13 处（3 规则×13，antd 文档示例同型，
    // 真实键盘可达性缺陷）——T006 布局层同批修复（本就动这五文件包 PageContainer），修毕转 error
    files: [
      'src/pages/{user,role,dept,tenant,tenant-package,login}/**/*.{ts,tsx}',
    ],
    rules: {
      'i18next/no-literal-string': 'warn',
      'jsx-a11y/anchor-is-valid': 'warn',
      'jsx-a11y/click-events-have-key-events': 'warn',
      'jsx-a11y/no-static-element-interactions': 'warn',
    },
  },
]);
