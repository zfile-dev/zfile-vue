import { shallowReactive } from 'vue'
import type { FileListItem } from '~/stores/file-data'
import type { StorageSourceItem } from '~/types/home'

type Source = Pick<StorageSourceItem, 'key' | 'name' | 'mountPath'>
export interface MountEntry {
  name: string
  path: string
  key?: string
  folder?: { source: string; path: string }
}

export const mountHref = (entry: MountEntry) =>
  entry.folder
    ? '/' + entry.folder.source + entry.folder.path.split('/').map(encodeURIComponent).join('/')
    : entry.key
      ? '/' + entry.key
      : entry.path === '/'
        ? '/'
        : '/?mount=' + encodeURIComponent(entry.path)

export const mountParent = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/'

export const mountDirectory = (base: string, path: string) =>
  (base === '/' ? '' : base) + path.replace(/\/+$/, '') || '/'

export function createMountTree(sources: Source[]) {
  const nodes = new Map<string, MountEntry>()
  const children = new Map<string, MountEntry[]>()
  const roots = new Map<string, string>()
  const append = (parent: string, entry: MountEntry) => {
    const list = children.get(parent) ?? []
    list.push(entry)
    children.set(parent, list)
  }
  for (const { mountPath, name, key } of sources) {
    if (!mountPath) {
      append('/', { name, key, path: '/' })
      continue
    }
    roots.set(key, mountPath)
    if (mountPath === '/') {
      nodes.set('/', { name, key, path: '/' })
      continue
    }
    let parent = '/'
    for (const segment of mountPath.slice(1).split('/')) {
      const path = mountDirectory(parent, '/' + segment)
      let node = nodes.get(path)
      if (!node) {
        node = shallowReactive({ name: segment, path })
        nodes.set(path, node)
        append(parent, node)
      }
      if (path === mountPath) node.key = key
      parent = path
    }
  }

  // 路径只在当前用户可见的挂载中解析，按完整目录段从深到浅查找。
  const resolve = (path: string) => {
    if (
      !path.startsWith('/') ||
      path.includes('\\') ||
      path.includes('//') ||
      path.split('/').some((part) => part === '.' || part === '..')
    )
      return
    let current = path.replace(/\/$/, '') || '/'
    while (true) {
      const node = nodes.get(current)
      if (node?.key) {
        const rest = path === current ? '' : path.slice(current === '/' ? 0 : current.length)
        return '/' + node.key + rest.split('/').map(encodeURIComponent).join('/')
      }
      if (current === '/') return
      current = mountParent(current)
    }
  }

  const list = (path: string) => children.get(path) ?? []
  const trail = (path: string) => {
    const result: MountEntry[] = []
    while (path !== '/') {
      const node = nodes.get(path)
      if (!node) return []
      result.unshift(node)
      path = mountParent(path)
    }
    return result
  }

  // 返回挂载点的上一级时，优先回到已浏览过的真实目录。
  const rememberFolders = (source: string, path: string, files: FileListItem[]) => {
    const base = roots.get(source)
    if (!base) return
    const entries = list(mountDirectory(base, path))
    if (!entries.length) return
    const folders = new Set(files.filter((file) => file.type === 'FOLDER').map((file) => file.name))
    for (const entry of entries) {
      if (entry.key) continue
      if (!folders.has(entry.name)) entry.folder = undefined
      else if (!entry.folder)
        entry.folder = { source, path: entry.path.slice(base === '/' ? 0 : base.length) }
    }
  }

  const back = (path: string): FileListItem => {
    const parent = mountParent(path)
    const node = nodes.get(parent)
    return {
      type: 'BACK',
      name: node?.name || '首页',
      path: parent,
      get mountHref() {
        return node ? mountHref(node) : '/'
      },
    }
  }

  const rows = (path: string, files: FileListItem[] = []): FileListItem[] => {
    const entries = list(path)
    if (!entries.length) return files
    const folders = new Set(files.filter((f) => f.type === 'FOLDER').map((f) => f.name))
    // 同名真实父目录保留原有内容，进入后再合并下一级挂载点。
    const visible = entries.filter((entry) => entry.key || !folders.has(entry.name))
    const covered = new Set(
      visible.filter((entry) => entry.path !== '/').map((entry) => entry.name)
    )
    return [
      ...visible.map((entry) => ({
        name: entry.name,
        path: mountHref(entry).slice(1),
        type: 'ROOT',
        size: 0,
        time: '-',
        virtual: !entry.key,
        icon: !entry.key ? 'folder' : entry.path === '/' ? 'root' : 'mount',
      })),
      ...files.filter((f) => !covered.has(f.name)),
    ]
  }
  return {
    nodes,
    roots,
    resolve,
    list,
    trail,
    rows,
    back,
    rememberFolders,
    home: nodes.get('/')?.key,
    enabled: roots.size > 0,
  }
}
