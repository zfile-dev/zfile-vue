import { concatPath, copyToClipboard } from '~/utils'
import { batchGeneratePathLinkReq, batchGenerateShortLinkReq } from '~/api/home/home'
import useRouterData from '~/composables/useRouterData'
import useStorageConfigStore from '~/stores/storage-config'
import useFileSelect from './useFileSelect'

interface LinkResultItem {
  name: string
  size: string
  time?: unknown
  path?: string
  icon?: string
  pathLink?: string
  shortLink?: string
  pathLinkQrCode?: Record<string, string>
  shortLinkQrCode?: Record<string, string>
}

interface LinkFileItem {
  name: string
  size?: number
  time?: unknown
  path?: string
  type?: string
  icon?: string
  fileType?: string
  [key: string]: unknown
}

interface LinkDialogContext {
  storageKey: string
  files: LinkFileItem[]
}

interface GenerateLinkFormData {
  expireTime: number | null
  customKey: string
}

interface LinkAddressItem {
  address?: string
}

type LinkDialogType = '' | 'shortLink' | 'pathLink' | 'all'

const generateLinkFormData = reactive<GenerateLinkFormData>({
  expireTime: null,
  customKey: '',
})
const currentLinkDialogType = ref<LinkDialogType>('')

const { storageKey } = useRouterData()
const { selectFiles, selectStatistics } = useFileSelect()
const storageConfigStore = useStorageConfigStore()

let copyRequestId = 0

const dataList = ref<LinkResultItem[]>([])
const data = computed<LinkResultItem | null>(() => {
  return dataList.value.length > 0 ? dataList.value[0] : null
})
const generateLinkResultDialogVisible = ref(false)
const createEmptyLinkDialogContext = (): LinkDialogContext => ({
  storageKey: '',
  files: [],
})
const linkDialogContext = ref<LinkDialogContext>(createEmptyLinkDialogContext())
const selectedLinkFiles = computed(() => linkDialogContext.value.files)
const selectedLinkFileCount = computed(() => selectedLinkFiles.value.length)

export default function useFileLink() {
  const toast = useToast()
  const hasLinkPermission = (type: LinkDialogType) => {
    if (type === 'pathLink') return Boolean(storageConfigStore.permission.pathLink)
    if (type === 'shortLink') return Boolean(storageConfigStore.permission.shortLink)
    if (type === 'all') return Boolean(storageConfigStore.permission.bothLink)
    return false
  }

  const warnLinkPermission = (type: LinkDialogType) => {
    const label = type === 'pathLink' ? '直链' : type === 'shortLink' ? '短链' : '直链和短链'
    toast.warning(`没有生成${label}的权限`)
  }

  const resolveRequestStorageKey = (storageKeyOverride?: string) => {
    return String(
      storageKeyOverride ?? linkDialogContext.value.storageKey ?? storageKey.value ?? ''
    )
  }

  const captureLinkSelection = (): LinkDialogContext => {
    return {
      storageKey: String(storageKey.value ?? ''),
      files: selectFiles.value.map((file) => ({
        name: file.name,
        size: file.size,
        time: file.time,
        path: file.path,
        type: file.type,
        icon: file.icon,
        fileType: file.fileType,
      })),
    }
  }

  const resetLinkDialogContext = () => {
    linkDialogContext.value = createEmptyLinkDialogContext()
  }

  const openGenerateLinkDialog = (type: LinkDialogType) => {
    if (!hasLinkPermission(type)) {
      warnLinkPermission(type)
      return
    }

    const context = captureLinkSelection()
    if (!context.files.length) {
      toast.warning('请至少选择一个文件')
      return
    }

    currentLinkDialogType.value = type
    linkDialogContext.value = context
    generateLinkFormData.customKey = ''
    generateLinkResultDialogVisible.value = true
  }

  const closeGenerateLinkResultDialog = () => {
    generateLinkResultDialogVisible.value = false
    dataList.value = []
    resetLinkDialogContext()
  }

  const copyText = (text: string) => {
    return copyToClipboard(text, '直链已复制')
  }

  const batchGetFilePathLink = async (
    files: LinkFileItem[],
    storageKeyOverride?: string
  ): Promise<string[]> => {
    const pathLinkList: string[] = []
    if (!storageConfigStore.permission.pathLink) {
      warnLinkPermission('pathLink')
      return pathLinkList
    }

    const resolvedStorageKey = resolveRequestStorageKey(storageKeyOverride)
    const param = {
      storageKey: resolvedStorageKey,
      paths: [] as string[],
      expireTime: 0,
    }
    files.forEach((file) => {
      const pathAndName = concatPath(file.path, file.name)
      param.paths.push(pathAndName)
    })
    if (!resolvedStorageKey) {
      console.warn('[file-link] 缺少 storageKey，已跳过批量生成直链', {
        paths: param.paths,
      })
      return pathLinkList
    }
    const res = (await batchGeneratePathLinkReq(param)) as ApiResponse<LinkAddressItem[]>
    ;(res.data || []).forEach((item) => {
      pathLinkList.push(item.address || '')
    })
    return pathLinkList
  }

  const copyPathLinks = async () => {
    const requestId = ++copyRequestId
    const { storageKey: key, files } = captureLinkSelection()
    if (!key || !files.length || !selectStatistics.value.isAllFile) {
      toast.warning('请选择文件')
      return
    }

    let links: string[]
    try {
      links = await batchGetFilePathLink(files, key)
    } catch (error) {
      // 有响应的请求错误已由 HTTP 拦截器提示。
      if (
        requestId === copyRequestId &&
        error instanceof Error &&
        !('response' in error && error.response)
      ) {
        toast.error('获取直链失败，请重试')
      }
      return
    }
    if (requestId !== copyRequestId || storageKey.value !== key || !hasLinkPermission('pathLink'))
      return
    if (links.length !== files.length || links.some((link) => !link.trim())) {
      toast.error('未能获取全部直链，请重试')
      return
    }
    await copyToClipboard(links.join('\n'), files.length === 1 ? '直链已复制' : '全部直链已复制')
  }

  const batchGetShortLink = async (
    files: LinkFileItem[],
    storageKeyOverride?: string
  ): Promise<string[]> => {
    const shortLinkList: string[] = []
    if (!storageConfigStore.permission.shortLink) {
      warnLinkPermission('shortLink')
      return shortLinkList
    }

    const resolvedStorageKey = resolveRequestStorageKey(storageKeyOverride)
    const param: {
      storageKey: string
      paths: string[]
      expireTime: number | null
      customKey?: string
    } = {
      storageKey: resolvedStorageKey,
      paths: [],
      expireTime: generateLinkFormData.expireTime,
    }
    files.forEach((file) => {
      const pathAndName = concatPath(file.path, file.name)
      param.paths.push(pathAndName)
    })
    if (!resolvedStorageKey) {
      console.warn('[file-link] 缺少 storageKey，已跳过批量生成短链', {
        paths: param.paths,
      })
      return shortLinkList
    }
    const enableCustomKey = storageConfigStore.permission.customShortLinkKey && files.length === 1
    if (enableCustomKey && generateLinkFormData.customKey) {
      param.customKey = generateLinkFormData.customKey.trim()
    }
    const res = (await batchGenerateShortLinkReq(param)) as ApiResponse<LinkAddressItem[]>
    ;(res.data || []).forEach((item) => {
      shortLinkList.push(item.address || '')
    })
    return shortLinkList
  }

  return {
    currentLinkDialogType,
    openGenerateLinkDialog,
    generateLinkFormData,
    selectedLinkFiles,
    selectedLinkFileCount,
    generateLinkResultDialogVisible,
    closeGenerateLinkResultDialog,
    copyText,
    data,
    dataList,
    batchGetFilePathLink,
    copyPathLinks,
    batchGetShortLink,
  }
}
