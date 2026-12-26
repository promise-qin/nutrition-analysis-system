import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'
import unocss from '@unocss/eslint-config/flat'
import autoImportGlobals from './.eslintrc-auto-import.json' with { type: 'json' }

// 003 T004 色值执法双轨化——ESLint 轨常量（本地改动见 UPSTREAM.md）。
// 基座既有 import 纪律选择器抽为常量：执法块与 vendored 豁免块复用同一数组
// （flat config 规则级整体替换，豁免块须还原 import 纪律，两处手抄必漂移）。
const IMPORT_TYPE_SYNTAX = [
  {
    selector: "ImportDeclaration[importKind='value'] > ImportSpecifier[importKind='type']",
    message: '纯类型导入改用独立的 import type'
  },
  {
    selector: "ImportDeclaration[importKind='value'] ~ ImportDeclaration[importKind='type']",
    message: 'import type 放在值导入前'
  }
]
// hex 色值字面量（整值匹配 3/6/8 位——AST 构造性免疫注释片段/HTML 实体/url(#id) 假阳性）
const HEX_COLOR_SYNTAX = {
  selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
  message: '硬编码 hex 色值——颜色一律走设计令牌（002 FR-001/SC-001，stylelint 轨管 style 块）'
}

export default tseslint.config(
  // Global ignores (replaces .eslintignore)
  {
    ignores: [
      'build/',
      'config/',
      'dist/',
      'dist*/',
      '*.js',
      '*.mjs',
      '!eslint.config.mjs',
      'test/unit/coverage/',
      'node_modules/',
      'src/main.ts',
      'src/types/auto-components.d.ts',
      'src/types/auto-imports.d.ts',
      // openapi-typescript 生成类型（003 T001 管线迁移——防生成文件炸 lint）
      'src/api/types/**'
    ]
  },

  // Base TypeScript config
  ...tseslint.configs.recommended,

  // Vue recommended config
  ...pluginVue.configs['flat/recommended'],

  // UnoCSS config
  unocss,

  // Vue files use vue-eslint-parser with TypeScript parser
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser
      }
    }
  },

  // Main rules config
  {
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
      globals: {
        ...autoImportGlobals.globals
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      }
    },
    rules: {
      // Vue rules
      'vue/no-reserved-component-names': 'off',
      'vue/custom-event-name-casing': 'off',
      'vue/attributes-order': 'off',
      'vue/one-component-per-file': 'off',
      'vue/html-closing-bracket-newline': 'off',
      'vue/html-indent': 'off', // Vue 模板缩进交给 Prettier，避免格式化规则互相拉扯。
      'vue/max-attributes-per-line': 'off',
      'vue/multiline-html-element-content-newline': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/attribute-hyphenation': 'off',
      'vue/require-default-prop': 'off',
      'vue/require-explicit-emits': 'off',
      'vue/require-toggle-inside-transition': 'off',
      'vue/html-self-closing': [
        'error',
        {
          html: {
            void: 'always',
            normal: 'never',
            component: 'always'
          },
          svg: 'always',
          math: 'always'
        }
      ],
      'vue/multi-word-component-names': 'off',
      'vue/no-v-html': 'off',
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],

      // 纯类型用独立的 import type，并放在值导入前（选择器常量化——见文件头部）
      'no-restricted-syntax': ['error', ...IMPORT_TYPE_SYNTAX],

      // TypeScript rules
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'off',
      '@typescript-eslint/no-wrapper-object-types': 'off',
      '@typescript-eslint/no-this-alias': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      'vue/no-ref-as-operand': 'off',
      'vue/no-mutating-props': 'off',
      'vue/no-side-effects-in-computed-properties': 'off',
      'no-use-before-define': 'off',
      '@typescript-eslint/no-use-before-define': 'off',
      'no-unused-vars': 'off',
      'space-before-function-paren': 'off',

      // UnoCSS rules - 芋艿：禁用 unocss 顺序提示
      '@unocss/order': 'off',
      '@unocss/order-attributify': 'off',
      'unocss/order': 'off',
      'unocss/order-attributify': 'off'
    }
  },

  // 003 T004 色值执法双轨化——ESLint 轨执法块（script 面）：.ts/.tsx 与 .vue script 段
  // 的 hex 字面量（核心规则对 vue-eslint-parser 产出的 ESTree AST 生效，template 表达式
  // 由下方 vue 块单独执法）。豁免边界=vendored 豁免块（文件级枚举，新增业务文件自动受检）。
  {
    files: ['src/**/*.{ts,tsx,vue}'],
    rules: {
      'no-restricted-syntax': ['error', ...IMPORT_TYPE_SYNTAX, HEX_COLOR_SYNTAX]
    }
  },
  {
    files: ['src/**/*.vue'],
    rules: {
      'vue/no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
          message: '硬编码 hex 色值（template 表达式）——颜色一律走设计令牌（002 FR-001/SC-001）'
        }
      ]
    }
  },

  // 003 T004 vendored 豁免块（13 文件=2026-12-26 ESLint 轨实跑红面全集）：
  // 基座框架层/演示页含整值 hex 字面量。flat config 规则级整体替换——本块把
  // no-restricted-syntax 还原为纯 import 纪律（常量复用防两处手抄漂移）、
  // vue/no-restricted-syntax 关闭（hex 执法豁免）。文件级枚举=我方代码/vendored
  // 边界：新增业务文件自动受检；上游删文件产生死键属 advisory watch 例行核对项。
  {
    files: [
      'src/store/modules/app.ts',
      'src/utils/color.ts',
      'src/components/captcha/utils/util.ts',
      'src/views/home/echarts-data.ts',
      'src/components/captcha/verify/verify-slide.vue',
      'src/components/captcha/verify/verify-picture-word.vue',
      'src/components/captcha/verify/verify-points.vue',
      'src/components/operate-log/operate-log.vue',
      'src/components/qrcode/qrcode.vue',
      'src/layout/components/setting/setting.vue',
      'src/views/home/index.vue',
      'src/views/home/index2.vue',
      'src/views/infra/redis/index.vue'
    ],
    rules: {
      'no-restricted-syntax': ['error', ...IMPORT_TYPE_SYNTAX],
      'vue/no-restricted-syntax': 'off'
    }
  }
)
