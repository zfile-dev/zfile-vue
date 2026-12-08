import type { RouteRecordRaw } from 'vue-router'

export const extensionRoutes = Object.values(
  import.meta.glob<RouteRecordRaw[]>('/src/pro/**/*.routes.ts', { eager: true, import: 'default' })
).flat()

const registrations = import.meta.glob('/src/pro/**/*.register.ts')
const loadedRegistrations = new Map<string, Promise<string | null>>()
const adminRegistration = /\/(?:admin-[^/]+|dashboard)\.register\.ts$/

export const loadExtensions = (admin: boolean): Promise<string[]> =>
  Promise.all(
    Object.entries(registrations)
      .filter(([path]) => admin || !adminRegistration.test(path))
      .map(([path, load]) => {
        let pending = loadedRegistrations.get(path)
        if (!pending) {
          pending = load().then(
            () => null,
            (error: unknown) => {
              console.error(`[extension] 扩展模块加载失败: ${path}`, error)
              loadedRegistrations.delete(path)
              return path
            }
          )
          loadedRegistrations.set(path, pending)
        }
        return pending
      })
  ).then((failed) => failed.filter((path): path is string => path !== null))
