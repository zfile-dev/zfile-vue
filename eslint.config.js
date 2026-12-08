import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import pluginPrettier from 'eslint-plugin-prettier/recommended'
import tseslint from 'typescript-eslint'
import globals from 'globals'
import autoImportGlobals from './presets/eslint/.eslintrc-auto-import.json' with { type: 'json' }

export default tseslint.config(
  {
    ignores: ['node_modules/**', 'dist/**', 'dev-dist/**', 'public/**', 'presets/types/**'],
  },

  js.configs.recommended,

  ...tseslint.configs.recommended,

  ...pluginVue.configs['flat/recommended'],

  pluginPrettier,

  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2021,
        ...autoImportGlobals.globals,
        ElMessage: 'readonly',
        ElMessageBox: 'readonly',
        ElLoading: 'readonly',
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
  },

  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
    rules: {
      'vue/component-name-in-template-casing': [
        'error',
        'PascalCase',
        {
          registeredComponentsOnly: false,
          ignores: [
            '/^el-/u',
            '/^i-/u',
            'router-link',
            'router-view',
            'transition',
            'transition-group',
            'keep-alive',
            'teleport',
            'component',
          ],
        },
      ],
    },
  },

  {
    rules: {
      'vue/no-v-html': 'off',
      'vue/multi-word-component-names': 'off',
      'prettier/prettier': 'error',
      'no-var': 'error',
      'prefer-const': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_|^e$|^error$',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
      '@typescript-eslint/no-wrapper-object-types': 'off',
    },
  },

  {
    ignores: ['src/pro/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(~|/src|\\.{1,2}(/\\.\\.)*)/pro(/|$)',
              message:
                'Pro 版模块只能由 src/pro 内部引用，核心代码通过 ~/extensions/registry 扩展点接入',
            },
          ],
        },
      ],
    },
  }
)
