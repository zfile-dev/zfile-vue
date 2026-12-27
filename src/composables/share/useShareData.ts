import type { PopPasswordResult, SortChangePayload } from '~/types/file-list'
import type { LocationQuery } from 'vue-router'
import {
  getShareInfoReq,
  getVerifiedShareInfoReq,
  getShareFileListReq,
  resolveShareFileDownloadUrl,
} from '~/api/home/share'
import useFilePwd from '~/composables/file/useFilePwd'
import useFileDataStore from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'
import { normalizeRouteValue } from '~/utils/route-value'
import useFileLoading from '~/composables/file/useFileLoading'
import useRouterData from '~/composables/useRouterData'
import { concatPath, getParentPath, getPathBaseName } from '~/utils'
import { rememberGuestLoginRedirect } from '~/utils/login-redirect'

import {
  describeShareAccessError,
  getShareLinkError,
  type ShareAccessError,
} from './shareAccessError'

interface ShareInfoData {
  needPassword?: boolean | null
  storageKey?: string | null
  sharePath?: string | null
  shareLinkInfo?: {
    storageKey?: string | null
    sharePath?: string | null
  }
  [key: string]: unknown
}

interface ShareFileItem {
  name: string
  path?: string
  type: string
  url?: string
  downloadUrl?: string | null
  [key: string]: unknown
}

interface ShareFileListData {
  fileItemList?: ShareFileItem[]
  currentPath?: string
  passwordPattern?: string
  permission?: FolderPermission
  shareLinkInfo?: ShareInfoData
}

interface ResponseData {
  code?: string
  msg?: string
}

interface UseShareDataResult {
  lastSuccessPath: Ref<string | undefined>
  listFailure: Ref<{ message: string; keepList: boolean } | null>
  retryList: () => Promise<void>
  shareInitializing: Ref<boolean>
  shareVerified: Ref<boolean>
  sharePassword: Ref<string>
  shareError: Ref<ShareAccessError | null>
  initShare: () => Promise<void>
  verifySharePassword: (password: string) => Promise<boolean>
  getShareFolderPassword: (path: string, ignoreTempPassword?: boolean) => string
  bindShareFolderPassword: () => (path: string) => string
  loadShareFiles: (
    path?: string,
    folderPassword?: string,
    rememberPassword?: boolean
  ) => Promise<void>
  sortShareChangeMethod: (_payload: SortChangePayload) => void
  clearShareRuntime: (reason?: string) => void
}

let singleton: UseShareDataResult | undefined

const { routerRef, routeRef } = useRouterData()

const normalizeQueryPath = (value: unknown): string => {
  const resolved = normalizeRouteValue(value, '/')
  return resolved || '/'
}

const getErrorResponseData = (error: unknown): ResponseData => {
  const err = error as {
    response?: {
      data?: ResponseData
    }
  }
  return err.response?.data || {}
}

export default function useShareData(): UseShareDataResult {
  if (singleton) {
    return singleton
  }

  const shareKey = computed(() => {
    return normalizeRouteValue(routeRef.value?.params?.shareKey, '')
  })

  const shareInfo = ref<ShareInfoData | null>(null)
  const shareInitializing = ref(true)
  const shareVerified = ref(false)
  const sharePassword = ref('')
  const _currentPath = ref('/')
  const lastSuccessPath = ref<string | undefined>(undefined)
  const shareError = ref<ShareAccessError | null>(null)
  const listFailure = ref<{ message: string; keepList: boolean } | null>(null)
  let listRequestId = 0
  let sessionId = 0
  const shareSearchParam = reactive({ orderBy: '', orderDirection: '' })

  const fileDataStore = useFileDataStore()
  const { getSharePathPwd, popPassword, putSharePathPwd } = useFilePwd()
  const storageConfigStore = useStorageConfigStore()
  const { loading, firstLoading } = useFileLoading()

  const resolveShareStorageKey = (shareData: ShareInfoData | null | undefined): string => {
    return shareData?.storageKey || shareData?.shareLinkInfo?.storageKey || ''
  }

  const updateShareRuntime = (shareData: ShareInfoData | null | undefined): boolean => {
    const resolvedStorageKey = resolveShareStorageKey(shareData)
    if (!resolvedStorageKey) {
      storageConfigStore.clearShareRuntime()
      return false
    }

    storageConfigStore.updateShareRuntime({
      shareKey: String(shareKey.value || ''),
      storageKey: resolvedStorageKey,
    })
    return true
  }

  const resolveShareBasePath = (): string => {
    return normalizeRouteValue(
      shareInfo.value?.sharePath || shareInfo.value?.shareLinkInfo?.sharePath,
      '/'
    )
  }

  const updateShareTitle = (path: string) => {
    const siteName = storageConfigStore.globalConfig.siteName
    const dirName = (path || '/').split('/').filter(Boolean).pop()
    document.title = dirName ? `${siteName} | ${dirName}` : `${siteName} | 分享`
  }

  const clearShareRuntime = (_reason?: string) => {
    listFailure.value = null
    lastSuccessPath.value = undefined
    sessionId++
    listRequestId++
    shareInitializing.value = false
    storageConfigStore.clearShareRuntime()
  }

  const pushShareRoute = (queryOverrides: LocationQuery = {}) => {
    const router = routerRef.value
    const route = routeRef.value
    if (!router || !route) {
      return
    }

    const base = `/share/${encodeURIComponent(shareKey.value)}`
    const nextQuery = { ...(route.query || {}), ...queryOverrides }
    router.push({ path: base, query: nextQuery })
  }

  const revertOnCancel = (requestedPath: string) => {
    const target =
      lastSuccessPath.value && lastSuccessPath.value !== requestedPath
        ? lastSuccessPath.value
        : getParentPath(requestedPath || '/')

    const currentPathInQuery = normalizeQueryPath(routeRef.value?.query?.path)
    if (routeRef.value && 'preview' in routeRef.value.query) {
      void routerRef.value?.replace({ path: routeRef.value.path, query: { path: target } })
      if (currentPathInQuery === target) {
        listFailure.value = { message: '此目录需要密码', keepList: false }
      }
      return
    }
    if (currentPathInQuery !== target) {
      pushShareRoute({ path: target })
    }
  }

  const handleUnavailableLink = (error: unknown) => {
    const failure = getShareLinkError(error)
    if (!failure) return false
    shareVerified.value = false
    shareError.value = failure
    clearShareRuntime('link-unavailable')
    return true
  }

  const verifySharePassword = async (password: string): Promise<boolean> => {
    const session = sessionId
    const key = shareKey.value
    try {
      const res = await getVerifiedShareInfoReq({ shareKey: shareKey.value, password })
      if (session !== sessionId || key !== shareKey.value || !res.data) return false
      shareInfo.value = res.data
      updateShareRuntime(res.data)
      return true
    } catch (error) {
      if (session !== sessionId || key !== shareKey.value || handleUnavailableLink(error))
        return false
      throw error
    }
  }

  const getShareFolderPassword = (path: string, ignoreTempPassword?: boolean): string => {
    return getSharePathPwd(shareKey.value, path, resolveShareBasePath(), ignoreTempPassword)
  }

  const bindShareFolderPassword = () => {
    const boundShareKey = shareKey.value
    const shareBasePath = resolveShareBasePath()
    return (path: string) => getSharePathPwd(boundShareKey, path, shareBasePath)
  }

  const loadShareFiles = async (
    path = '/',
    folderPassword?: string,
    rememberPassword?: boolean
  ): Promise<void> => {
    const request = ++listRequestId
    const key = shareKey.value
    const isCurrent = () => request === listRequestId && key === shareKey.value
    listFailure.value = null
    loading.value = true
    try {
      type ShareFileListRequest = Parameters<typeof getShareFileListReq>[0]
      const requestPath = path || '/'
      const shareBasePath = resolveShareBasePath()
      // 进入分享目录时仅使用已记住的密码，临时密码只用于会话内预览。
      const resolvedFolderPassword =
        folderPassword || getSharePathPwd(shareKey.value, requestPath, shareBasePath, true)
      const requestData = {
        shareKey: shareKey.value,
        path: requestPath,
        password: sharePassword.value,
        folderPassword: resolvedFolderPassword,
        orderBy:
          shareSearchParam.orderBy || storageConfigStore.globalConfig.defaultSortField || 'name',
        orderDirection:
          shareSearchParam.orderDirection ||
          storageConfigStore.globalConfig.defaultSortOrder ||
          'asc',
      } as ShareFileListRequest & { folderPassword?: string }

      const res = (await getShareFileListReq(
        requestData as ShareFileListRequest
      )) as ApiResponse<ShareFileListData>

      if (!isCurrent()) return

      if (resolvedFolderPassword) {
        const passwordPattern =
          res.data.passwordPattern || concatPath('/', shareBasePath, requestPath, '/')
        putSharePathPwd(shareKey.value, passwordPattern, resolvedFolderPassword, rememberPassword)
      }

      let list: ShareFileItem[] = (res.data.fileItemList || []).map((item) => {
        if (item.type !== 'FILE' || !item.url) {
          return item
        }
        return {
          ...item,
          url: resolveShareFileDownloadUrl(item.url),
          downloadUrl: item.downloadUrl ? resolveShareFileDownloadUrl(item.downloadUrl) : null,
        }
      })

      const cur = res.data.currentPath || path || '/'
      _currentPath.value = cur
      // 与路由和重试请求按原值匹配，服务端返回的 currentPath 可能补有前导斜杠。
      lastSuccessPath.value = requestPath
      updateShareTitle(cur)

      if (cur !== '/') {
        const parentPath = getParentPath(cur)
        list = [{ name: getPathBaseName(parentPath), path: parentPath, type: 'BACK' }, ...list]
      }
      fileDataStore.updateFileList(list)

      storageConfigStore.updateFolderConfig({
        ...storageConfigStore.folderConfig,
        permission: res.data.permission || {},
      })
      loading.value = false
      firstLoading.value = true

      if (res.data.shareLinkInfo) {
        shareInfo.value = res.data.shareLinkInfo
        updateShareRuntime(res.data.shareLinkInfo)
      }
    } catch (error) {
      if (!isCurrent()) return
      loading.value = false
      if (handleUnavailableLink(error)) return
      const data = getErrorResponseData(error)
      if (isShareLoginRequired(error)) {
        redirectToShareLogin()
        return
      }
      if (
        data.code === constant.responseCode.INVALID_PASSWORD ||
        data.code === constant.responseCode.REQUIRED_PASSWORD
      ) {
        const isInvalidPassword = data.code === constant.responseCode.INVALID_PASSWORD
        ;(
          popPassword({
            title: isInvalidPassword ? '密码错误' : '提示',
            message: isInvalidPassword
              ? '文件夹密码错误，请重新输入：'
              : '此文件夹已加密，请输入密码：',
            defaultValue: getSharePathPwd(shareKey.value, path, resolveShareBasePath(), true),
            initialInputErrorMessage: isInvalidPassword ? '密码错误，请重新输入' : '',
          }) as Promise<PopPasswordResult>
        )
          .then(async ({ value, checkbox }) => {
            if (isCurrent()) await loadShareFiles(path, value, Boolean(checkbox))
          })
          .catch(() => {
            if (isCurrent()) revertOnCancel(path)
          })
      } else {
        listFailure.value = {
          message: data.msg || '暂时无法读取分享文件，请重试。',
          keepList:
            lastSuccessPath.value === (path || '/') && fileDataStore.fileListSource.length > 0,
        }
      }
    }
  }

  const sortShareChangeMethod = ({ prop, order }: SortChangePayload) => {
    shareSearchParam.orderBy = prop || ''
    shareSearchParam.orderDirection = order === 'descending' ? 'desc' : 'asc'
    const nextPath = normalizeQueryPath(routeRef.value?.query?.path)
    loadShareFiles(nextPath)
  }

  const redirectToShareLogin = () => {
    const redirect = rememberGuestLoginRedirect(routeRef.value?.fullPath || '/')
    const loginHref =
      routerRef.value?.resolve({ path: '/login', query: redirect ? { redirect } : {} }).href ||
      '/login'
    window.location.href = loginHref
  }

  const isShareLoginRequired = (error: unknown) =>
    getErrorResponseData(error).code === constant.responseCode.SHARE_LOGIN_REQUIRED

  const initShare = async () => {
    shareInfo.value = null
    shareVerified.value = false
    sharePassword.value = ''
    shareError.value = null
    _currentPath.value = '/'
    lastSuccessPath.value = undefined
    clearShareRuntime('init-start')
    shareInitializing.value = true
    const session = sessionId
    const key = shareKey.value
    const isCurrent = () => session === sessionId && key === shareKey.value

    try {
      try {
        const shareRes = (await getShareInfoReq(shareKey.value)) as ApiResponse<ShareInfoData>
        if (!isCurrent()) return
        shareInfo.value = shareRes.data
        if (!shareRes.data.needPassword) updateShareRuntime(shareRes.data)
      } catch (error) {
        if (!isCurrent()) return
        if (isShareLoginRequired(error)) {
          shareError.value = describeShareAccessError(error)
          redirectToShareLogin()
          return
        }
        shareError.value = describeShareAccessError(error)
        clearShareRuntime('init-failed')
        return
      }

      const urlPassword = normalizeRouteValue(routeRef.value?.query?.pwd, '')
      if (urlPassword) {
        sharePassword.value = urlPassword
      }

      const initPath = normalizeQueryPath(routeRef.value?.query?.path)

      if (!shareInfo.value?.needPassword || urlPassword) {
        if (urlPassword) {
          const ok = await verifySharePassword(urlPassword)
          if (isCurrent() && ok) {
            shareVerified.value = true
            await loadShareFiles(initPath)
          }
        } else {
          shareVerified.value = true
          await loadShareFiles(initPath)
        }
      } else {
        updateShareTitle('/')
      }
    } finally {
      if (isCurrent()) shareInitializing.value = false
    }
  }

  singleton = {
    lastSuccessPath,
    listFailure,
    retryList: () => loadShareFiles(normalizeQueryPath(routeRef.value?.query?.path)),
    shareInitializing,
    shareVerified,
    sharePassword,
    shareError,
    initShare,
    verifySharePassword,
    getShareFolderPassword,
    bindShareFolderPassword,
    loadShareFiles,
    sortShareChangeMethod,
    clearShareRuntime,
  }

  return singleton
}
