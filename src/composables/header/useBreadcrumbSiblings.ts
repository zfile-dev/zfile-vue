import { loadFileListReq } from '~/api/home/home'
import useFilePwd from '~/composables/file/useFilePwd'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import { concatPath, concatPathAndEncodeAll } from '~/utils'
import { getErrorCode } from '~/utils/http-error'
import { mountDirectory, mountHref, mountParent } from '~/utils/storage-mounts'
import { normalizeRouteValue } from '~/utils/route-value'
import type { BreadcrumbItem } from '~/types/breadcrumb'
import type { FileListResponse } from '~/types/file-list'

interface StorageFileItem {
  name?: string
  displayName?: string
  type?: string
}

const normalizeRouteSegments = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map((item) => String(item)).filter(Boolean)
  if (value === undefined || value === null || value === '') return []
  return [String(value)]
}

export default function useBreadcrumbSiblings() {
  const router = useRouter()
  const { storageList, mountTree } = useHeaderStorageList()
  const { getPathPwd, putPathPwd, popPassword } = useFilePwd()

  const buildStorageSiblings = (
    item: BreadcrumbItem,
    resolvedStorageKey: string
  ): BreadcrumbItem[] => {
    const location = router.resolve(item.href)
    const tree = mountTree.value
    if (tree.enabled) {
      const mount = resolvedStorageKey
        ? tree.roots.get(resolvedStorageKey)
        : normalizeRouteValue(location.query.mount)
      const entries = tree.list(mount ? mountParent(mount) : '/')
      const siblings = entries.map((entry) => {
        const href = mountHref(entry)
        return {
          name: entry.name,
          href,
          disable: router.resolve(href).fullPath === location.fullPath,
        }
      })
      return mount || resolvedStorageKey ? siblings : [{ ...item, disable: true }, ...siblings]
    }
    const currentPath = location.path
    const siblings = storageList.value
      .filter((storage) => Boolean(storage.key))
      .map((storage) => {
        const href = concatPathAndEncodeAll('/', storage.key)
        return {
          name: storage.name || storage.key,
          href,
          disable: router.resolve(href).path === currentPath,
        }
      })

    if (!resolvedStorageKey) {
      return [{ ...item, disable: true }, ...siblings]
    }
    return siblings.length ? siblings : [{ ...item, disable: true }]
  }

  const requestFolderSiblings = async (
    item: BreadcrumbItem,
    storageKey: string,
    parentPath: string,
    password = getPathPwd(parentPath),
    rememberPassword?: boolean
  ): Promise<BreadcrumbItem[] | null> => {
    try {
      const response = (await loadFileListReq({
        storageKey,
        path: parentPath,
        password,
        orderBy: 'name',
        orderDirection: 'asc',
      })) as FileListResponse<StorageFileItem>

      const passwordPattern = response.data?.passwordPattern || ''
      if (passwordPattern && password) {
        putPathPwd(passwordPattern, password, rememberPassword)
      }

      const currentPath = router.resolve(item.href).path
      const folders = (response.data?.files || [])
        .filter((file) => file.type === 'FOLDER' && file.name)
        .map((file) => ({ ...file, name: String(file.name), type: 'FOLDER', path: parentPath }))
      const tree = mountTree.value
      const base = tree.roots.get(storageKey)
      const entries = base ? tree.rows(mountDirectory(base, parentPath), folders) : folders
      const siblings = entries.map((file) => {
        const name = file.name
        const href =
          file.type === 'ROOT'
            ? '/' + file.path
            : concatPathAndEncodeAll('/', storageKey, parentPath, name)
        return {
          name: String(file.displayName || name),
          href,
          disable: router.resolve(href).path === currentPath,
        }
      })

      if (!siblings.some((sibling) => sibling.disable)) {
        siblings.unshift({ ...item, disable: true })
      }
      return siblings
    } catch (error) {
      const code = getErrorCode(error)
      const isInvalidPassword = code === constant.responseCode.INVALID_PASSWORD
      const needsPassword = code === constant.responseCode.REQUIRED_PASSWORD || isInvalidPassword
      if (!needsPassword) throw error

      let passwordResult: { value: string; checkbox: boolean }
      try {
        passwordResult = await popPassword({
          title: isInvalidPassword ? '密码错误' : '提示',
          message: isInvalidPassword
            ? '文件夹密码错误，请重新输入：'
            : '此文件夹已加密，请输入密码：',
          defaultValue: getPathPwd(parentPath, { ignoreTempPassword: true }),
          initialInputErrorMessage: isInvalidPassword ? '密码错误，请重新输入' : '',
        })
      } catch {
        return null
      }
      return requestFolderSiblings(
        item,
        storageKey,
        parentPath,
        passwordResult.value,
        passwordResult.checkbox
      )
    }
  }

  const loadBreadcrumbSiblings = async (
    item: BreadcrumbItem,
    _index: number
  ): Promise<BreadcrumbItem[] | null> => {
    const resolved = router.resolve(item.href)
    const resolvedStorageKey = normalizeRouteValue(resolved.params.storageKey)
    const pathSegments = normalizeRouteSegments(resolved.params.fullpath)

    if (!resolvedStorageKey || pathSegments.length === 0) {
      return buildStorageSiblings(item, resolvedStorageKey)
    }

    const parentPath = concatPath('/', pathSegments.slice(0, -1).join('/')) || '/'
    return requestFolderSiblings(item, resolvedStorageKey, parentPath)
  }

  return {
    loadBreadcrumbSiblings,
  }
}
