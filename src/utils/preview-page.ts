import type { RouteLocationNormalizedLoaded } from 'vue-router'
import type { FileViewErrorMode } from '~/composables/file/useFileViewError'
import type { FileListItem } from '~/stores/file-data'
import { concatPathAndEncodeAll } from '~/utils/models/path'

type FileRoute = Pick<RouteLocationNormalizedLoaded, 'path' | 'params' | 'query'>

export function isPreviewPage(route: FileRoute) {
  return Boolean(route.params.storageKey || route.params.shareKey) && 'preview' in route.query
}

export function directoryLocation(route: FileRoute, folder?: string) {
  if (route.params.shareKey) {
    const path = route.query.path
    return { path: route.path, query: typeof path === 'string' && path !== '/' ? { path } : {} }
  }
  return {
    path:
      folder && route.params.storageKey
        ? concatPathAndEncodeAll('/', String(route.params.storageKey), folder)
        : route.path,
    query: {},
  }
}

// 仅保留目录定位信息。分享密码、临时签名等凭据不能进入可复制的地址。
export function previewLocation(route: FileRoute, name: string, folder?: string, viewer?: string) {
  const directory = directoryLocation(route, folder)
  return {
    path: directory.path,
    query: { ...directory.query, preview: name, ...(viewer ? { viewer } : {}) },
  }
}

export const previewErrors: Record<FileViewErrorMode, string> = {
  forbidden: '没有预览此文件的权限',
  'folder-missing': '文件不存在或已被移动',
  'storage-invalid': '文件不存在或您无权访问',
  'password-required': '请输入目录密码后预览文件',
  general: '文件预览失败，请稍后重试',
}

export function resolvePageFile(route: FileRoute, files: FileListItem[], permitted: boolean) {
  if (!permitted) return { error: previewErrors.forbidden }
  const { preview, viewer } = route.query
  if (typeof preview !== 'string' || !preview || preview.includes('/')) {
    return { error: '预览地址无效' }
  }
  const file = files.find((item) => item.type === 'FILE' && item.name === preview)
  if (!file) return { error: previewErrors['folder-missing'] }
  const key = viewer === undefined ? file.fileType : viewer
  if (
    !file.preview ||
    typeof key !== 'string' ||
    !file.availablePreviewers?.some((item) => item.key === key)
  ) {
    return { error: '此文件暂不支持该预览方式', unsupported: file }
  }
  return { file, key }
}
