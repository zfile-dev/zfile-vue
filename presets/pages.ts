import { existsSync } from 'fs'
import { resolve } from 'path'
import Pages from 'vite-plugin-pages'

export const filePages = (isProduction: boolean) =>
  Pages({
    dirs: [
      'src/pages',
      ...(existsSync(resolve(import.meta.dirname, '../src/pro/pages')) ? ['src/pro/pages'] : []),
    ],
    extensions: ['vue', 'md', 'tsx'],
    exclude: [
      '**/pages/file.vue',
      '401.vue',
      '403.vue',
      '404.vue',
      '500.vue',
      // 排除所有页面私有组件目录，防止注册为页面路由
      '**/components/**',
      '**/_*/**',
      '**/_*.vue',
      ...(isProduction ? ['dev/**'] : []),
    ],
  })
