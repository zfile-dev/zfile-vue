import { existsSync } from 'fs'
import { resolve } from 'path'
import { env, isProduction } from './shared/env.ts'
import Vue from '@vitejs/plugin-vue'
import Pages from 'vite-plugin-pages'
import Icons from 'unplugin-icons/vite'
import vueJsx from '@vitejs/plugin-vue-jsx'
import ViteRestart from 'vite-plugin-restart'
import Layouts from 'vite-plugin-vue-meta-layouts'
import AutoImport from 'unplugin-auto-import/vite'
import IconsResolver from 'unplugin-icons/resolver'
import { FileSystemIconLoader } from 'unplugin-icons/loaders'
import Components from 'unplugin-vue-components/vite'
import VueDevTools from 'vite-plugin-vue-devtools'
import { visualizer } from 'rollup-plugin-visualizer'
import { VueUseComponentsResolver } from 'unplugin-vue-components/resolvers'
import Modules from 'vite-plugin-use-modules'
import { VitePWA } from 'vite-plugin-pwa'
import { GenerateTitle } from './plugins/html.ts'
import { AdminSearchIndex } from './plugins/admin-search-index.ts'
import { ElementPlusUsedStyles } from './plugins/element-plus-styles.ts'
import { ElementPlusDirectImports } from './plugins/element-plus-direct-imports.ts'
import { KatexWoff2Fonts } from './plugins/katex-fonts.ts'
import {
  AutoImportResolvers,
  ElementPlusDirectResolver,
  normalizeResolvers,
} from './shared/resolvers.ts'

export default () => {
  const enableBuildVisualizer =
    process.env.npm_lifecycle_event === 'vis' || env.VITE_APP_BUILD_VISUALIZER

  return [
    Modules({
      auto: true,
    }),
    GenerateTitle(),
    AdminSearchIndex(),
    ElementPlusUsedStyles(resolve(import.meta.dirname, '../src')),
    ElementPlusDirectImports(),
    KatexWoff2Fonts(),
    Vue({
      include: [/\.vue$/, /\.md$/],
    }),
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
    }),
    Layouts(),
    Icons({
      autoInstall: true,
      compiler: 'vue3',
      defaultClass: 'icon',
      defaultStyle: '',
      customCollections: {
        custom: FileSystemIconLoader('./src/assets/icons', (svg) => {
          return svg
            .replace(/<\?xml[^>]*\?>/g, '')
            .replace(/<!DOCTYPE[^>]*>/gi, '')
            .replace(/^(\s*<svg)([^>]*)(>)/i, (_match, start, attrs, end) => {
              const cleanedAttrs = attrs
                .replace(/\s*width="[^"]*"/g, '')
                .replace(/\s*height="[^"]*"/g, '')
              return `${start} width="1em" height="1em"${cleanedAttrs}${end}`
            })
            .trim()
        }),
      },
    }),
    Components({
      extensions: ['vue', 'md', 'tsx'],
      // 模板虚拟模块也需要组件解析，否则生产构建会留下无法解析的组件名。
      include: [/\.vue(?:$|\?)/, /\.md(?:$|\?)/, /\.tsx(?:$|\?)/],
      dts: resolve(import.meta.dirname, './types/components.d.ts'),
      resolvers: [
        {
          type: 'directive',
          resolve: (name: string) =>
            name === 'Loading' ? { name: 'vLoading', from: '~/directives/v-loading' } : undefined,
        },
        ...normalizeResolvers({
          onlyExist: [
            [ElementPlusDirectResolver(), 'element-plus'],
            [VueUseComponentsResolver(), '@vueuse/components'],
          ],
          include: [
            IconsResolver({
              customCollections: ['custom'],
            }),
          ],
        }),
      ],
    }),
    env.VITE_APP_API_AUTO_IMPORT &&
      AutoImport({
        dirs: [
          env.VITE_APP_API_AUTO_IMPORT && 'src/stores/**',
          env.VITE_APP_API_AUTO_IMPORT && 'src/composables/**',
          env.VITE_APP_API_AUTO_IMPORT && 'src/constant/**',
        ],
        include: [/\.vue$/, /\.ts$/, /\.js$/],
        vueTemplate: true,
        dts: './presets/types/auto-imports.d.ts',
        imports: ['vue', 'pinia', 'vue-router', '@vueuse/core'],
        resolvers: AutoImportResolvers,
        eslintrc: {
          enabled: true,
          globalsPropValue: true,
          filepath: 'presets/eslint/.eslintrc-auto-import.json',
        },
      }),
    enableBuildVisualizer &&
      visualizer({
        open: false,
        gzipSize: true,
        brotliSize: true,
      }),
    ViteRestart({
      restart: ['.env*', 'presets/tov.[jt]s', 'presets/shared/**/*'],
    }),
    vueJsx(),
    env.VITE_APP_DEV_TOOLS && VueDevTools(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src/sw',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectRegister: null,
      devOptions: {
        enabled: false,
        type: 'module',
      },
      includeAssets: undefined,
      includeManifestIcons: false,
      manifest: false,
      injectManifest: {
        globPatterns: [],
        injectionPoint: '__ZFILE_EMPTY_PRECACHE_MANIFEST__',
      },
    }),
  ]
}
