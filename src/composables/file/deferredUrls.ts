import { toRaw } from 'vue'
import type { FileItemResult } from '~/types/home'

type FileLink = {
  name?: string
  url?: string
  downloadUrl?: string | null
  thumbnailUrl?: string | null
}
type Loader = (names: string[], signal?: AbortSignal) => Promise<FileItemResult[]>

// 绑定到本次目录响应的对象，避免同名文件跨目录、跨登录会话复用。
const loaders = new WeakMap<FileLink, Loader>()
const pending = new WeakMap<FileLink, Promise<void>>()

export function bindDeferredUrls(files: (FileLink & { type?: string })[], load: Loader) {
  for (const file of files) {
    if (file.type === 'FILE' && file.name && !file.url) loaders.set(toRaw(file), load)
  }
}

export const needsUrl = (file: FileLink) => !file.url && loaders.has(toRaw(file))

export async function resolveFileUrls(files: FileLink[], signal?: AbortSignal) {
  const groups = new Map<Loader, Set<FileLink>>()
  const waiting = new Set<Promise<void>>()
  for (const file of files) {
    if (file.url) continue
    const key = toRaw(file)
    const load = loaders.get(key)
    if (!load) continue
    const existing = pending.get(key)
    if (existing) {
      waiting.add(existing)
      continue
    }
    if (!groups.has(load)) groups.set(load, new Set())
    groups.get(load)!.add(file)
  }
  for (const [load, group] of groups) {
    const list = [...group]
    for (let i = 0; i < list.length; i += 200) {
      if (signal?.aborted) throw new DOMException('取消获取文件链接', 'AbortError')
      const batch = list.slice(i, i + 200)
      const request = load(
        batch.map((item) => item.name!),
        signal
      ).then((rows) => {
        if (signal?.aborted) throw new DOMException('取消获取文件链接', 'AbortError')
        const byName = new Map(rows.map((row) => [row.name, row]))
        for (const file of batch) {
          const row = byName.get(file.name!)
          if (!row?.url) continue
          file.downloadUrl = row.downloadUrl
          file.thumbnailUrl = row.thumbnailUrl
          file.url = row.url
        }
      })
      // 可被单个视图取消的请求不能被其他消费者依赖。
      if (!signal) for (const file of batch) pending.set(toRaw(file), request)
      try {
        await request
      } finally {
        if (!signal) for (const file of batch) pending.delete(toRaw(file))
      }
    }
  }
  await Promise.all(waiting)
}
