import { bindDeferredUrls } from './deferredUrls'
import { createEventHook } from '@vueuse/core'
import type { FileListResponse, SortChangePayload } from '~/types/file-list'
import { concatPathAndEncodeAll, getPathBaseName } from '~/utils'
import { getErrorCode, getErrorPayload } from '~/utils/http-error'
import useFileContextMenu from '~/composables/file/useFileContextMenu'
import path from 'path-browserify'
import { loadFileListReq, loadStorageConfigReq } from '~/api/home/home'
import useRouterData from '~/composables/useRouterData'
import useFilePwd from '~/composables/file/useFilePwd'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import useFileLoading from '~/composables/file/useFileLoading'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'
import useGlobalConfigStore from '~/stores/global-config'
import useFileSearch from '~/composables/file/useFileSearch'
import type { FileSearchState } from '~/types/extension'
import useFilePreview from '~/composables/file/useFilePreview'
import useFileOperator from '~/composables/file/useFileOperator'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileViewError, {
  type FileViewErrorMode,
  type FileViewErrorIcon,
} from '~/composables/file/useFileViewError'
import useGalleryViewMode from '~/composables/file/useGalleryViewMode'
import { shouldShowStorageRoot } from '~/utils/root-view'
import { normalizeGalleryPolicy, type GalleryPolicyInput } from '~/utils/gallery-mode'

interface LoadFileParam {
  path?: string
  password?: string
  rememberPassword?: boolean
  init?: boolean
  storageKey?: string
  orderBy?: string
  orderDirection?: string
  [key: string]: unknown
}

interface FileListRequestParam {
  storageKey?: string
  path: string
  password: string
  orderBy?: string
  orderDirection?: string
}

interface FileDataRow extends Partial<FileListItem> {
  name?: string
  type?: string
  path?: string
  fileType?: string
  [key: string]: unknown
}

const directoryListed = createEventHook<{ source: string; path: string; files: FileListItem[] }>()

const { contextMenuTargetFile, contextMenuTargetBlank } = useFileContextMenu()
const { routerRef, fullpath, storageKey, currentPath } = useRouterData()
const { getPathPwd, putPathPwd, popPassword } = useFilePwd()
const { storageList, storageListAsFileList, storageListLoaded, findStorageByKey } =
  useHeaderStorageList()
const {
  loading,
  firstLoading,
  basicLoading,
  skeletonLoading,
  markLoadingLocation,
  markCommittedLocation,
} = useFileLoading()
const fileDataStore = useFileDataStore()
const storageConfigStore = useStorageConfigStore()
let activeLoad: { controller: AbortController; initial?: FileListRequestParam } | undefined

const configFailure = shallowRef<{ message: string; retry: () => void } | null>(null)

const cancelDirectoryLoad = () => {
  configFailure.value = null
  activeLoad?.controller.abort()
  activeLoad = undefined
}

watch(
  [storageKey, currentPath],
  () => {
    cancelDirectoryLoad()
    storageConfigStore.folderConfig.readmeText = null
  },
  { flush: 'sync' }
)
const title = useTitle(storageConfigStore.globalConfig.siteName)
const globalConfigStore = useGlobalConfigStore()
let fileSearch: FileSearchState | undefined
const getFileSearch = () => (fileSearch ??= useFileSearch())
const { openWithPreviewer } = useFilePreview()
const { selectRows, clearSelection } = useFileSelect()
const { setError, clearError } = useFileViewError()
const { applyGalleryPolicy } = useGalleryViewMode()

const logLoadFile = (action: string, payload: Record<string, unknown>) => {
  if (import.meta.env.DEV) {
    console.log('[文件列表加载]', action, payload)
  }
}

const SKELETON_ROW_HEIGHT = 46
const SKELETON_TOP_OFFSET = 220

const skeletonData = reactive<FileListItem[]>([])
if (skeletonData.length === 0) {
  const skeletonSize = Number(globalConfigStore.zfileConfig.skeleton.size) || 0
  const viewportRows =
    typeof window === 'undefined'
      ? skeletonSize
      : Math.max(6, Math.ceil((window.innerHeight - SKELETON_TOP_OFFSET) / SKELETON_ROW_HEIGHT))
  for (let i = 0; i < Math.min(skeletonSize, viewportRows); i++) {
    skeletonData.push({ name: '', type: 'SKELETON' })
  }
}

const searchParam = reactive({
  path: '',
  orderBy: '',
  orderDirection: '',
})

export default function useFileData() {
  const sortChangeMethod = ({ prop, order }: SortChangePayload) => {
    searchParam.orderBy = prop || ''
    searchParam.orderDirection = order === 'descending' ? 'desc' : 'asc'
    loadFile()
  }

  const loadFile = (initParam?: LoadFileParam) => {
    fileDataStore.updateCacheInfo(null)
    getFileSearch().showSearchResult.value = false
    if (!storageKey.value) {
      return
    }
    // 无权访问存储源时由首页展示存储源错误，目录请求可能将它覆盖成文件夹错误。
    if (storageListLoaded.value && !findStorageByKey(storageKey.value)) {
      loading.value = false
      return
    }
    const loadPath = (initParam?.path as string) || currentPath.value
    const resolvedPassword =
      initParam?.password ?? getPathPwd(loadPath, { ignoreTempPassword: initParam?.init })
    const requestParam: FileListRequestParam = {
      storageKey: storageKey.value,
      path: loadPath,
      password: resolvedPassword,
      orderBy: (searchParam.orderBy || storageConfigStore.globalConfig.defaultSortField) as string,
      orderDirection: (searchParam.orderDirection ||
        storageConfigStore.globalConfig.defaultSortOrder) as string,
    }
    // 只合并尚未完成的相同初始化。手动刷新和写入后的刷新必须读取新数据。
    const pending = activeLoad?.initial
    if (
      initParam?.init &&
      pending &&
      pending.storageKey === requestParam.storageKey &&
      pending.path === requestParam.path &&
      pending.password === requestParam.password &&
      pending.orderBy === requestParam.orderBy &&
      pending.orderDirection === requestParam.orderDirection
    ) {
      return
    }

    cancelDirectoryLoad()
    clearError()
    loading.value = true
    markLoadingLocation(storageKey.value, loadPath)
    const controller = new AbortController()
    activeLoad = { controller, initial: initParam?.init ? requestParam : undefined }
    const loadStartAt = Date.now()

    const requestStorageId = storageKey.value as string
    logLoadFile('开始', {
      storageKey: requestStorageId,
      path: loadPath,
      orderBy: requestParam.orderBy,
      orderDirection: requestParam.orderDirection,
      skeletonLoading: skeletonLoading.value,
    })
    const isCurrent = () =>
      activeLoad?.controller === controller &&
      requestStorageId === storageKey.value &&
      loadPath === currentPath.value
    const listing = loadFileListReq({ ...requestParam, deferUrls: true }, controller.signal)
    // 配置可先返回，但列表通过密码和访问校验后才能更新页面。
    const fetchConfig = () =>
      loadStorageConfigReq(
        {
          storageKey: requestStorageId,
          path: loadPath,
          password: resolvedPassword,
        },
        controller.signal
      )
        .then(({ data }) => {
          if (!data?.permission || !data.metadata) throw new Error('目录配置不完整')
          return { data }
        })
        .catch((error: unknown) => ({ error }))
    const config = fetchConfig()
    const applyConfig = async (request: ReturnType<typeof fetchConfig>) => {
      const result = await request
      if (!isCurrent()) return
      if ('error' in result) {
        const message =
          getErrorPayload(result.error).msg ||
          (result.error instanceof Error ? result.error.message : '目录配置读取失败')
        configFailure.value = {
          message,
          retry: () => {
            if (!isCurrent() || !configFailure.value) return
            configFailure.value = null
            void applyConfig(fetchConfig())
          },
        }
        return
      }
      const raw = result.data
      const folderConfig = {
        ...raw,
        ...normalizeGalleryPolicy(raw),
      } as typeof storageConfigStore.folderConfig
      storageConfigStore.updateFolderConfig(folderConfig)
      if (typeof raw.rootPath === 'string') storageConfigStore.updateUserRootPath(raw.rootPath)
      fileDataStore.updateOldStorageKey(requestStorageId)
      return folderConfig
    }
    void listing
      .then(async (response: FileListResponse<FileDataRow>) => {
        if (!isCurrent()) return
        const passwordPattern = response.data.passwordPattern || ''
        putPathPwd(passwordPattern, requestParam.password, initParam?.rememberPassword)

        const fileList: FileDataRow[] = [...(response.data.files || [])]

        if (response.data.deferredUrls) {
          bindDeferredUrls(fileList, async (urlNames, signal) => {
            const result = await loadFileListReq({ ...requestParam, urlNames }, signal)
            return result.data.files
          })
        }

        if (loadPath !== '' && loadPath !== '/') {
          fileList.unshift({
            name: getPathBaseName(path.resolve(currentPath.value, '../')),
            path: path.resolve(loadPath, '../'),
            type: 'BACK',
          })
        }

        const commitFileList = (galleryPolicy: GalleryPolicyInput) => {
          if (!isCurrent()) return

          applyGalleryPolicy({
            storageKey: requestStorageId,
            path: loadPath,
            files: fileList as unknown as FileListItem[],
            policy: galleryPolicy,
          })
          fileDataStore.updateFileList(fileList as unknown as FileListItem[])
          void directoryListed.trigger({
            source: requestStorageId,
            path: loadPath,
            files: fileDataStore.fileListSource,
          })
          fileDataStore.updateCacheInfo(response.data.cache ?? null)
          markCommittedLocation(requestStorageId, loadPath)
          loading.value = false
          firstLoading.value = true
          selectRows.value = []
          logLoadFile('成功', {
            storageKey: requestStorageId,
            path: loadPath,
            fileCount: fileList.length,
            costMs: Date.now() - loadStartAt,
          })

          if (fullpath.value && fullpath.value.length > 0) {
            title.value =
              storageConfigStore.globalConfig.siteName +
              ' | ' +
              fullpath.value[fullpath.value.length - 1]
          } else {
            title.value = storageConfigStore.globalConfig.siteName + ' | 首页'
          }
        }

        const sameStorage = requestStorageId === fileDataStore.oldStorageKey
        const lastPolicy = storageConfigStore.folderConfig
        // 同源目录可先展示列表，但权限和可用操作必须等本次配置确认。
        storageConfigStore.invalidateFolderConfig()
        if (sameStorage) commitFileList(lastPolicy)
        const folderConfig = await applyConfig(config)
        if (!sameStorage && isCurrent()) commitFileList(folderConfig ?? {})
      })
      .catch((error: unknown) => {
        if (!isCurrent()) return
        controller.abort()
        const data = { code: getErrorCode(error) || undefined, msg: getErrorPayload(error).msg }
        const err = error as { message?: string }
        logLoadFile('失败', {
          storageKey: requestStorageId,
          path: loadPath,
          code: data.code,
          msg: data.msg,
          costMs: Date.now() - loadStartAt,
        })
        const onConfirm = (password: string, rememberPassword: boolean) => {
          if (isCurrent()) loadFile({ password, rememberPassword })
        }
        const onCancel = () => {
          if (!isCurrent()) return
          loading.value = false
          if (
            (loadPath === '/' || loadPath === '') &&
            shouldShowStorageRoot(
              storageConfigStore.globalConfig.rootViewMode,
              storageList.value.length
            )
          ) {
            fileDataStore.updateFileList(storageListAsFileList.value as unknown as FileListItem[])
            routerRef.value?.push('/')
            title.value = storageConfigStore.globalConfig.siteName + ' | 首页'
          } else {
            const parentPath = path.resolve(loadPath, '../')
            routerRef.value?.push('/' + storageKey.value + parentPath)
          }
        }
        if (data.code === constant.responseCode.INVALID_PASSWORD) {
          ;(
            popPassword({
              title: '密码错误',
              message: '文件夹密码错误，请重新输入：',
              defaultValue: getPathPwd(loadPath, { ignoreTempPassword: true }),
              initialInputErrorMessage: '密码错误，请重新输入',
            }) as Promise<{ value: string; checkbox: boolean }>
          )
            .then(({ value, checkbox }) => {
              onConfirm(value, checkbox)
            })
            .catch(() => {
              onCancel()
            })
        } else if (data.code === constant.responseCode.REQUIRED_PASSWORD) {
          popPassword(onConfirm, onCancel)
        } else {
          loading.value = false
          fileDataStore.updateFileList([])
          const msg = data.msg || err.message || '加载文件列表失败，请稍后重试'
          console.warn('[文件列表加载] 非密码类异常，结束加载', {
            storageKey: requestStorageId,
            path: loadPath,
            code: data.code,
            msg,
          })
          showLoadFailureError({
            code: data.code,
            msg,
            loadPath,
            storageKey: requestStorageId,
          })
        }
      })
      .finally(() => {
        if (activeLoad?.controller === controller) activeLoad.initial = undefined
      })
  }

  const showLoadFailureError = (params: {
    code?: string
    msg: string
    loadPath: string
    storageKey: string | undefined
  }) => {
    const { code, msg, loadPath, storageKey: errStorageKey } = params

    let mode: FileViewErrorMode = 'general'
    let icon: FileViewErrorIcon = 'general'
    let title = '目录加载失败'

    const lowered = msg.toLowerCase()
    const looksMissing = /不存在|找不到|未找到|not\s*found|no\s*such/i.test(msg)
    const looksForbidden =
      /未授权|无权限|无权访问|拒绝|forbidden|denied/i.test(msg) ||
      code === constant.responseCode.FORBIDDEN ||
      code === constant.responseCode.UNAUTHORIZED ||
      lowered.includes('unauthorized')

    if (looksForbidden) {
      mode = 'forbidden'
      icon = 'forbidden'
      title = '无权访问该目录'
    } else if (looksMissing) {
      mode = 'folder-missing'
      icon = 'folder'
      title = '目录不存在或已被删除'
    }

    const isAtRoot = loadPath === '' || loadPath === '/'
    const parentPath = path.resolve(loadPath || '/', '../')

    const actions: Array<{
      label: string
      variant?: 'primary' | 'default'
      handler: () => void
    }> = []

    if (!isAtRoot) {
      actions.push({
        label: '返回上级',
        variant: 'primary',
        handler: () => {
          routerRef.value?.push(concatPathAndEncodeAll('/', errStorageKey, parentPath))
        },
      })
      actions.push({
        label: '回存储源根',
        handler: () => {
          routerRef.value?.push('/' + errStorageKey)
        },
      })
    } else {
      actions.push({
        label: '返回首页',
        variant: 'primary',
        handler: () => {
          routerRef.value?.push('/')
        },
      })
    }

    actions.push({
      label: '重试',
      handler: () => {
        loadFile()
      },
    })

    setError({
      mode,
      icon,
      title,
      detail: msg,
      actions,
    })
  }

  const openRow = (row: FileDataRow, fromContextMenu?: boolean) => {
    if (!row?.name) {
      return
    }

    if (
      !fromContextMenu &&
      (contextMenuTargetFile.value === true || contextMenuTargetBlank.value === true)
    ) {
      return
    }

    fileDataStore.updateCurrentClickRow(row as unknown as FileListItem)
    if (row.type === 'FILE') {
      const { downloadSingleFile } = useFileOperator() as unknown as {
        downloadSingleFile: (_row: FileDataRow) => void
      }

      const fileType = row.fileType

      if (
        storageConfigStore.folderConfig.permission.preview &&
        fileType &&
        constant.previewFileType.includes(fileType)
      ) {
        openWithPreviewer(row, fileType)
      } else {
        downloadSingleFile(row)
        clearSelection()
      }
    } else {
      const rowPath = (row.path as string) || ''
      if (row.type === 'ROOT') {
        routerRef.value?.push(rowPath)
        ;(storageConfigStore.folderConfig as { readmeText: string | null }).readmeText = ''
      } else if (row.type === 'BACK') {
        const fullPath = concatPathAndEncodeAll('/', storageKey.value, rowPath)
        routerRef.value?.push(fullPath)
        ;(storageConfigStore.folderConfig as { readmeText: string | null }).readmeText = ''
      } else {
        if (row.type === 'FOLDER' && getFileSearch().showSearchResult.value) {
          getFileSearch().suspendSearch()
        }
        const fullPath = concatPathAndEncodeAll('/', storageKey.value, rowPath, row.name)
        routerRef.value?.push(fullPath)
        ;(storageConfigStore.folderConfig as { readmeText: string | null }).readmeText = ''
      }
    }
  }

  return {
    configFailure,
    onDirectoryListed: directoryListed.on,
    loadFile,
    openRow,
    searchParam,
    sortChangeMethod,
    skeletonLoading,
    skeletonData,
    basicLoading,
    loading,
    cancelDirectoryLoad,
  }
}
