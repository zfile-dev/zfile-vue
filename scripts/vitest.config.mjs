import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Icons from 'unplugin-icons/vite'
import Layouts from 'vite-plugin-vue-meta-layouts'
import { filePages } from '../presets/pages.ts'

export default defineConfig({
  plugins: [
    vue(),
    filePages(true),
    Layouts(),
    Icons({ compiler: 'vue3' }),
    AutoImport({ imports: ['vue'], dts: false }),
  ],
  resolve: { alias: { '~': fileURLToPath(new URL('../src', import.meta.url)) } },
  define: {
    __FRONT_GIT_SHA__: JSON.stringify('test'),
    __FRONT_COMMIT_TIME__: '0',
    __FRONT_BUILD_TIME__: '0',
  },
  test: {
    include: ['scripts/*.spec.mjs'],
    environment: 'jsdom',
    restoreMocks: true,
    unstubGlobals: true,
  },
})
