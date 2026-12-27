import { resolve } from 'path'
import Tov from './presets/tov.ts'
import { env } from './presets/shared/env.ts'
import { defineConfig } from 'vite'
import type { Rolldown } from 'vite'

const codeMirrorCoreRE =
  /[\\/]node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:@codemirror[\\/](?:view|state|language|commands|search|autocomplete|lint|theme-one-dark)|@lezer[\\/](?:common|highlight|lr)|style-mod|w3c-keyname|crelt|@marijn[\\/]find-cluster-break|vue-codemirror|codemirror)[\\/]/
const ICONS_MERGE_THRESHOLD = 8_000
const ELEMENT_PLUS_MERGE_THRESHOLD = 20_000
const elementPlusRE = /[\\/]node_modules[\\/](?:\.pnpm[\\/]element-plus@|element-plus[\\/])/
const extensionRegisterRE = /[\\/]src[\\/]pro[\\/][^\\/]+\.register\.ts$/
const elementPlusBarrelRE =
  /[\\/]element-plus[\\/]es[\\/](?:index|component|plugin|defaults|make-installer|components[\\/]index)\.mjs$/
const echartsRE =
  /[\\/]node_modules[\\/](?:\.pnpm[\\/](?:echarts@|zrender@|vue-echarts@)|echarts[\\/]|zrender[\\/]|vue-echarts[\\/])/
const assetUrlRE = /[?&]url$/
const vitePreloadHelperRE = /^\0vite[\\/]preload-helper\.js$/
const vueVendorRE =
  /[\\/]node_modules[\\/](?:\.pnpm[\\/](?:@vue\+|vue@|vue-router@|pinia@)|@vue[\\/]|vue[\\/]|vue-router[\\/]|pinia[\\/])/
const fileViewEntryRE = /[\\/]src[\\/](?:layouts|pages)[\\/]file\.vue$/
type ChunkingContext = { getModuleInfo: (moduleId: string) => Rolldown.ModuleInfo | null }
const createReachTester = (target: { test: (id: string) => boolean }) => {
  const cache = new Map<string, boolean>()
  return (id: string, ctx: ChunkingContext) => {
    const cached = cache.get(id)
    if (cached !== undefined) return cached
    const visited = new Set<string>()
    const queue = [id]
    let reached = false
    while (queue.length && !reached) {
      const current = queue.pop()!
      if (visited.has(current)) continue
      visited.add(current)
      const known = cache.get(current)
      if (known !== undefined) {
        reached = known
        continue
      }
      reached = target.test(current)
      if (!elementPlusBarrelRE.test(current)) {
        queue.push(...(ctx.getModuleInfo(current)?.importers ?? []))
      }
    }
    cache.set(id, reached)
    return reached
  }
}
const isReachedByExtensionRegister = createReachTester(extensionRegisterRE)
const isReachedByFileView = createReachTester(fileViewEntryRE)
const iconsRE = /^~icons[\\/]|^virtual:icons[\\/]/
const appSourceRE = /^[^\0]*[\\/]src[\\/]/
const mainEntryRE = /[\\/]src[\\/]main\.ts$/
const isAppSource = (id: string) =>
  appSourceRE.test(id) && !id.includes('node_modules') && !extensionRegisterRE.test(id)
const scopedVendorName = (id: string, scope: string) => {
  if (iconsRE.test(id)) return `icons-${scope}`
  if (elementPlusRE.test(id)) return `element-plus-${scope}`
  if (scope === 'startup' && isAppSource(id)) return `app-${scope}`
  return null
}
const isReachedByMain = createReachTester(mainEntryRE)
const createFamilyTester = (familyRE: RegExp) => {
  const cache = new Map<string, boolean>()
  const inFamily = (id: string, ctx: ChunkingContext, stack: Set<string>): boolean => {
    const cached = cache.get(id)
    if (cached !== undefined) return cached
    if (familyRE.test(id) || stack.has(id)) return true
    const info = ctx.getModuleInfo(id)
    if (!info || info.isEntry || elementPlusBarrelRE.test(id)) return false
    const parents = [...info.importers, ...info.dynamicImporters]
    stack.add(id)
    const result = parents.length > 0 && parents.every((parent) => inFamily(parent, ctx, stack))
    stack.delete(id)
    if (!result || !stack.size) cache.set(id, result)
    return result
  }
  return (id: string, ctx: ChunkingContext) => inFamily(id, ctx, new Set())
}
const fileFamilyRE =
  /[\\/]src[\\/](?:layouts[\\/]file|pages[\\/](?:file|favorite|share[\\/][^\\/]+))\.vue$/
const adminFamilyRE = /[\\/]src[\\/](?:layouts[\\/]admin\.vue$|(?:pro[\\/])?pages[\\/]admin[\\/])/
const routeModuleRE = /[\\/]src[\\/](?:pro[\\/])?(?:pages|layouts)[\\/].+\.vue$/
const layoutReachTesters = {
  file: createReachTester(/[\\/]src[\\/]layouts[\\/]file\.vue$/),
  admin: createReachTester(/[\\/]src[\\/]layouts[\\/]admin\.vue$/),
}
const routeFamilyReachTesters = [
  createReachTester({ test: (id) => routeModuleRE.test(id) && fileFamilyRE.test(id) }),
  createReachTester({ test: (id) => routeModuleRE.test(id) && adminFamilyRE.test(id) }),
  createReachTester({
    test: (id) => routeModuleRE.test(id) && !fileFamilyRE.test(id) && !adminFamilyRE.test(id),
  }),
]
const isSharedByRouteFamilies = (id: string, ctx: ChunkingContext) =>
  routeFamilyReachTesters.filter((isReached) => isReached(id, ctx)).length >= 2
const isCapturedBeforeLayout = (id: string, ctx: ChunkingContext) =>
  vueVendorRE.test(id) ||
  vitePreloadHelperRE.test(id) ||
  isReachedByMain(id, ctx) ||
  isReachedByExtensionRegister(id, ctx) ||
  (isAppSource(id) && isSharedByRouteFamilies(id, ctx)) ||
  ((iconsRE.test(id) || elementPlusRE.test(id)) && isReachedByFileView(id, ctx))
const isDynamicEntry = (id: string, ctx: ChunkingContext) =>
  !!ctx.getModuleInfo(id)?.dynamicImporters.length
const createSubtreeTester = (
  accept: (id: string, ctx: ChunkingContext) => boolean,
  isSafeDependency: (id: string, ctx: ChunkingContext) => boolean
) => {
  const cache = new Map<string, boolean>()
  const test = (id: string, ctx: ChunkingContext, stack: Set<string>): boolean => {
    const cached = cache.get(id)
    if (cached !== undefined) return cached
    if (stack.has(id)) return true
    stack.add(id)
    const result =
      accept(id, ctx) &&
      (ctx.getModuleInfo(id)?.importedIds ?? []).every(
        (dep) =>
          isCapturedBeforeLayout(dep, ctx) || isSafeDependency(dep, ctx) || test(dep, ctx, stack)
      )
    stack.delete(id)
    if (!result || !stack.size) cache.set(id, result)
    return result
  }
  return (id: string, ctx: ChunkingContext) => test(id, ctx, new Set())
}
const createLayoutScope = (name: keyof typeof layoutReachTesters, familyRE: RegExp) => {
  const isReachedByLayout = layoutReachTesters[name]
  const isOnlyUsedByFamily = createFamilyTester(familyRE)
  const isReachedByOtherRoute = createReachTester({
    test: (id) => routeModuleRE.test(id) && !familyRE.test(id),
  })
  const isShared = createSubtreeTester(
    (id, ctx) =>
      !isCapturedBeforeLayout(id, ctx) &&
      !isDynamicEntry(id, ctx) &&
      isReachedByLayout(id, ctx) &&
      !isOnlyUsedByFamily(id, ctx) &&
      !isReachedByOtherRoute(id, ctx),
    () => false
  )
  const isScoped = createSubtreeTester(isOnlyUsedByFamily, isShared)
  return {
    shared: (id: string, ctx: ChunkingContext) =>
      isShared(id, ctx) ? `layout-${name}-shared` : null,
    scoped: (id: string, ctx: ChunkingContext) =>
      !isDynamicEntry(id, ctx) && isReachedByLayout(id, ctx) && isScoped(id, ctx)
        ? `layout-${name}`
        : null,
  }
}
const layoutScopes = [
  createLayoutScope('file', fileFamilyRE),
  createLayoutScope('admin', adminFamilyRE),
]
const firstLayoutChunkName = (
  id: string,
  ctx: ChunkingContext,
  kind: 'shared' | 'scoped'
): string | null => {
  for (const scope of layoutScopes) {
    const name = scope[kind](id, ctx)
    if (name) return name
  }
  return null
}

if (!env.VITE_APP_BUILD_CSS_SPLIT) {
  console.log('[vite] 已关闭 CSS 拆分（VITE_APP_BUILD_CSS_SPLIT=false）')
}

if (env.VITE_APP_BUILD_SOURCEMAP) {
  console.log('[vite] 已开启 sourcemap 构建（VITE_APP_BUILD_SOURCEMAP=true）')
}

export default defineConfig({
  resolve: {
    alias: {
      '~/': `${resolve(import.meta.dirname, 'src')}/`,
    },
  },
  build: {
    assetsInlineLimit: 10_000,
    cssCodeSplit: env.VITE_APP_BUILD_CSS_SPLIT,
    sourcemap: env.VITE_APP_BUILD_SOURCEMAP,
    cssTarget: ['chrome99', 'safari15.4', 'firefox97'],
    reportCompressedSize: false,
    // 抑制第三方库的 Rolldown 模块格式警告（mpegts.js / artplayer）
    rolldownOptions: {
      onwarn(warning, defaultHandler) {
        if (warning.code === 'CANNOT_CALL_NAMESPACE' || warning.code === 'COMMONJS_VARIABLE_IN_ESM')
          return
        defaultHandler(warning)
      },
      output: {
        chunkFileNames: (chunk) => `assets/${chunk.name.split('~')[0]}-[hash].js`,
        codeSplitting: {
          groups: [
            {
              name: 'vite-preload-helper',
              test: vitePreloadHelperRE,
              priority: 40,
            },
            {
              name: 'vue-vendor',
              test: vueVendorRE,
              priority: 30,
            },
            {
              name: 'element-plus-vendor',
              test: elementPlusRE,
              tags: ['$initial'],
              priority: 20,
            },
            {
              name: 'icons-vendor',
              test: iconsRE,
              tags: ['$initial'],
              priority: 20,
            },
            {
              name: 'app-initial',
              test: (id) => !mainEntryRE.test(id),
              tags: ['$initial'],
              priority: 18,
            },
            {
              name: (id, ctx) => {
                const name = scopedVendorName(id, 'startup')
                return name &&
                  (isReachedByExtensionRegister(id, ctx) ||
                    (isAppSource(id) && isSharedByRouteFamilies(id, ctx)))
                  ? name
                  : null
              },
              priority: 16,
            },
            {
              name: 'extensions',
              test: extensionRegisterRE,
              priority: 15.5,
            },
            {
              name: (id, ctx) => {
                const name = scopedVendorName(id, 'file')
                return name && isReachedByFileView(id, ctx) ? name : null
              },
              priority: 15,
            },
            {
              name: (id, ctx) => firstLayoutChunkName(id, ctx, 'shared'),
              priority: 14.5,
            },
            {
              name: (id, ctx) => firstLayoutChunkName(id, ctx, 'scoped'),
              priority: 14,
            },
            {
              name: 'element-plus-lazy',
              test: elementPlusRE,
              priority: 10,
              entriesAware: true,
              entriesAwareMergeThreshold: ELEMENT_PLUS_MERGE_THRESHOLD,
            },
            {
              name: 'icons-lazy',
              test: iconsRE,
              priority: 10,
              entriesAware: true,
              entriesAwareMergeThreshold: ICONS_MERGE_THRESHOLD,
            },
            {
              name: 'upload-vendor',
              test: /[\\/]node_modules[\\/](?:\.pnpm[\\/](?:@uppy\+|tus-js-client@)|@uppy[\\/]|tus-js-client[\\/])/,
              priority: 10,
            },
            {
              name: 'codemirror-core',
              test: codeMirrorCoreRE,
              priority: 10,
            },
            {
              name: 'echarts-vendor',
              test: (id) => echartsRE.test(id) && !assetUrlRE.test(id),
              priority: 10,
            },
            {
              name: 'music-metadata-vendor',
              test: /[\\/]node_modules[\\/](?:\.pnpm[\\/]music-metadata@|music-metadata[\\/])/,
              priority: 10,
            },
          ],
        },
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {},
    },
  },
  define: {
    'process.env': {},
    __FRONT_GIT_SHA__: JSON.stringify(process.env.VITE_APP_GIT_SHA || 'dev'),
    __FRONT_COMMIT_TIME__: JSON.stringify(process.env.VITE_APP_COMMIT_TIME || ''),
    __FRONT_BUILD_TIME__: JSON.stringify(
      process.env.VITE_APP_BUILD_TIME ||
        new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai', hour12: false })
    ),
  },
  server: {
    host: '0.0.0.0',
  },
  optimizeDeps: {
    // 禁用运行时依赖发现，避免页面刷新
    noDiscovery: true,
    // 对 CJS 依赖强制启用互操作，避免 default 导出异常
    needsInterop: [
      'iconv-lite',
      'highlight.js/lib/common',
      'detect-file-encoding-and-language',
      'debug',
    ],
    include: [
      'element-plus',
      'element-plus/es',
      'element-plus/es/components/*/index.mjs',
      'element-plus/es/components/focus-trap/index',
      'highlight.js/lib/common',
      'iconv-lite',
      'detect-file-encoding-and-language',
      'hls.js/light',
      'write-excel-file/browser',
      'path-browserify',
      'minimatch',
      'mitt',
      '@uppy/core',
      '@uppy/tus',
      'md5',
      'nprogress',
      'beautify-qrcode',
      'katex',
      'music-metadata',
      '@tokenizer/http',
      'md-editor-v3 > @lucide/vue',
    ],
  },
  plugins: [Tov()],
})
