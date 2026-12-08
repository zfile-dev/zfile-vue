/// <reference lib="webworker" />
/// <reference types="vite-plugin-pwa/info" />

/** 安装用的 Service Worker 不拦截请求，避免动态下载路径被当作前端页面处理。 */

const serviceWorker = globalThis as unknown as ServiceWorkerGlobalScope

// injectManifest 构建需要一个可替换标记；globPatterns 为空，替换结果不会被使用。
const unusedPrecacheInjectionPoint = '__ZFILE_EMPTY_PRECACHE_MANIFEST__'
serviceWorker.addEventListener(unusedPrecacheInjectionPoint, () => undefined)

serviceWorker.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('workbox-') || key.startsWith('zfile-'))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => undefined)
  )
})
