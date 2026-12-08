import type { ExpireTimeItem } from '~/types/generate-link'
import { computed, nextTick, ref, watch } from 'vue'
import useFileLink from '~/composables/file/useFileLink'
import useQrCodeBackground from '~/composables/useQrCodeBackground'
import useStorageConfigStore from '~/stores/storage-config'
import {
  copyToClipboard,
  fileSizeFormat,
  formatLocalDateTime,
  getFileSuffix,
  isMobile,
} from '~/utils'
import { getFileIconName } from '~/utils/models/file'
import { buildAllQrCodeStyles } from '~/utils/qrCodeStyleRenderer'

interface FileItem {
  name: string
  size?: number
  time?: unknown
  path?: string
  type?: string
  icon?: string
  fileType?: string
  [key: string]: unknown
}

interface LinkConfigFormExpose {
  validate: () => Promise<boolean>
  clearValidate: () => void
}

let writeExcelFilePromise: Promise<unknown> | null = null

const loadWriteExcelFile = async () => {
  if (!writeExcelFilePromise) {
    writeExcelFilePromise = import('write-excel-file/browser').then((mod) => mod.default || mod)
  }
  return writeExcelFilePromise
}

export default function useGenerateLinkDialog() {
  const toast = useToast()
  const router = useRouter()
  const storageConfigStore = useStorageConfigStore()
  const {
    generateLinkResultDialogVisible,
    data,
    dataList,
    currentLinkDialogType,
    generateLinkFormData,
    selectedLinkFiles,
    selectedLinkFileCount,
    closeGenerateLinkResultDialog,
    batchGetFilePathLink,
    batchGetShortLink,
  } = useFileLink()

  const pathLinkReady = ref(false)
  const shortLinkReady = ref(false)
  const pathLinkLoading = ref(false)
  const shortLinkLoading = ref(false)
  const pathQrLoading = ref(false)
  const shortQrLoading = ref(false)
  const linkConfigFormRef = ref<LinkConfigFormExpose>()
  let pathLinkRequestId = 0
  let shortLinkRequestId = 0
  let pathQrRequestId = 0
  let shortQrRequestId = 0

  const { backgroundImage, hasBackground } = useQrCodeBackground()
  const isSingleFile = computed(() => selectedLinkFileCount.value === 1)
  const hasAnyReady = computed(() => pathLinkReady.value || shortLinkReady.value)
  const listLoading = computed(() => pathLinkLoading.value || shortLinkLoading.value)
  const showDialogFooter = computed(
    () => isSingleFile.value || (isMobile.value && hasAnyReady.value)
  )
  const needShortLinkConfig = computed(
    () => currentLinkDialogType.value === 'shortLink' || currentLinkDialogType.value === 'all'
  )
  const showPathLink = computed(
    () =>
      !!storageConfigStore.permission.pathLink &&
      (currentLinkDialogType.value === 'all' || currentLinkDialogType.value === 'pathLink')
  )
  const showShortLink = computed(
    () =>
      !!storageConfigStore.permission.shortLink &&
      (currentLinkDialogType.value === 'all' || currentLinkDialogType.value === 'shortLink')
  )
  const expireTimeOptions = computed<ExpireTimeItem[]>(() => {
    const raw = storageConfigStore.globalConfig.linkExpireTimes as unknown
    return Array.isArray(raw) ? (raw as ExpireTimeItem[]) : []
  })
  const singleStep = computed<'config' | 'success'>(() =>
    needShortLinkConfig.value && !shortLinkReady.value ? 'config' : 'success'
  )
  const singleResultLoading = computed(
    () =>
      (showPathLink.value && pathLinkLoading.value) ||
      (showShortLink.value && shortLinkLoading.value)
  )
  const singleResultReady = computed(
    () =>
      (!showPathLink.value || pathLinkReady.value) && (!showShortLink.value || shortLinkReady.value)
  )
  const singleModeTitle = computed(() => {
    if (currentLinkDialogType.value === 'pathLink') return '获取直链'
    if (currentLinkDialogType.value === 'shortLink') return '创建短链'
    return '获取直链与短链'
  })
  const singleSubmitLabel = computed(() =>
    currentLinkDialogType.value === 'all' ? '获取直链和短链' : '创建短链'
  )
  const singleSuccessTitle = computed(() => {
    if (currentLinkDialogType.value === 'pathLink') return '直链获取成功'
    if (currentLinkDialogType.value === 'shortLink') return '短链创建成功'
    return '链接获取成功'
  })
  const singleHeaderTitle = computed(() => {
    if (singleStep.value === 'config' || !singleResultReady.value) return singleModeTitle.value
    return singleSuccessTitle.value
  })
  const dialogTitle = computed(() => {
    const typeLabel =
      currentLinkDialogType.value === 'shortLink'
        ? '短链'
        : currentLinkDialogType.value === 'all'
          ? '直链 & 短链'
          : '直链'
    return selectedLinkFileCount.value > 1
      ? `${typeLabel}，共 ${selectedLinkFileCount.value} 个文件`
      : typeLabel
  })
  const dialogClass = computed(() => {
    const baseClass = isSingleFile.value
      ? 'zf-generate-link-dialog__single zf-link-share-dialog zf-dialog-fill'
      : 'zf-generate-link-dialog__multi'
    return [
      baseClass,
      isSingleFile.value && singleStep.value === 'success'
        ? 'zf-generate-link-dialog__single--success zf-link-share-dialog--success'
        : '',
      isSingleFile.value
        ? 'zf-dialog-body-scroll'
        : 'zf-dialog-max-w-95 zf-dialog-max-h-90 zf-dialog-content-flex-col',
    ]
      .filter(Boolean)
      .join(' ')
  })
  const dialogTop = computed(() => (isSingleFile.value ? '5vh' : '6vh'))

  const resolveLinkFileIcon = (file: Pick<FileItem, 'name' | 'type' | 'icon'>) => {
    return file.icon || getFileIconName({ type: file.type || 'FILE', name: file.name })
  }
  const multiFileHeaderIcons = computed(() => {
    return selectedLinkFiles.value.slice(0, 3).map((file) => ({
      name: String(file.name || ''),
      icon: resolveLinkFileIcon(file as Pick<FileItem, 'name' | 'type' | 'icon'>),
    }))
  })
  const multiFileHiddenIconCount = computed(() => {
    return Math.max(selectedLinkFileCount.value - multiFileHeaderIcons.value.length, 0)
  })
  const selectedFileTotalSizeText = computed(() => {
    const totalSize = selectedLinkFiles.value.reduce((sum, item) => {
      return sum + (typeof item.size === 'number' ? item.size : 0)
    }, 0)
    return totalSize === 0 ? '0 B' : fileSizeFormat(totalSize)
  })
  const selectedFileTypeSummary = computed(() => {
    const uniqueTypes = Array.from(
      new Set(
        selectedLinkFiles.value.map((item) => {
          if (item.type === 'FOLDER') return '文件夹'
          const suffix = getFileSuffix(String(item.name || ''))
          return suffix === 'other' ? '其他' : suffix.toUpperCase()
        })
      )
    )
    if (!uniqueTypes.length) return '未知'
    if (uniqueTypes.length === 1) return uniqueTypes[0]
    return `${uniqueTypes.slice(0, 2).join('、')} 等 ${uniqueTypes.length} 类`
  })
  const formatExpireLabel = (item: ExpireTimeItem) => {
    const timeUnits: Record<string, string> = {
      s: '秒',
      m: '分',
      h: '时',
      d: '天',
      w: '周',
      M: '月',
      y: '年',
      forever: '永久',
    }
    const unit = String(item.unit || '')
    return `${unit === 'forever' ? '' : String(item.value ?? '')} ${timeUnits[unit] || unit}`.trim()
  }
  const currentExpireTimeLabel = computed(() => {
    const matched = expireTimeOptions.value.find(
      (item) => item.seconds === generateLinkFormData.expireTime
    )
    return matched ? formatExpireLabel(matched) : ''
  })
  const multiFileHintText = computed(() =>
    showShortLink.value && !shortLinkReady.value ? '设置有效期后可批量生成短链' : ''
  )

  const initFileList = (files: FileItem[]) => {
    dataList.value = files.map((file) => ({
      name: file.name,
      size: fileSizeFormat(file.size || 0),
      time: file.time,
      path: file.path,
      icon: resolveLinkFileIcon(file),
      pathLink: undefined,
      shortLink: undefined,
    }))
  }
  const generateQrData = async (link: string): Promise<Record<string, string>> => {
    const options = { text: link, correctLevel: 2, isSpace: false }
    return buildAllQrCodeStyles(options, hasBackground.value ? backgroundImage.value : '')
  }
  const refreshSingleQrCode = async (type: 'pathLink' | 'shortLink', link: string) => {
    const target = dataList.value[0]
    if (!target) return
    const loading = type === 'pathLink' ? pathQrLoading : shortQrLoading
    const requestId = type === 'pathLink' ? ++pathQrRequestId : ++shortQrRequestId
    loading.value = true
    try {
      const qrCode = await generateQrData(link)
      const currentRequestId = type === 'pathLink' ? pathQrRequestId : shortQrRequestId
      const currentLink = type === 'pathLink' ? target.pathLink : target.shortLink
      if (requestId !== currentRequestId || dataList.value[0] !== target || currentLink !== link)
        return
      if (type === 'pathLink') target.pathLinkQrCode = qrCode
      else target.shortLinkQrCode = qrCode
    } catch (error) {
      const currentRequestId = type === 'pathLink' ? pathQrRequestId : shortQrRequestId
      if (requestId !== currentRequestId) return
      console.error(`[GenerateLink] ${type === 'pathLink' ? '直链' : '短链'}二维码生成失败`, error)
      toast.error('二维码生成失败，请重试')
    } finally {
      const currentRequestId = type === 'pathLink' ? pathQrRequestId : shortQrRequestId
      if (requestId === currentRequestId) loading.value = false
    }
  }
  const generatePathLinks = async (files: FileItem[]) => {
    const requestId = ++pathLinkRequestId
    pathLinkLoading.value = true
    try {
      const pathLinks = await batchGetFilePathLink(files)
      if (requestId !== pathLinkRequestId || !generateLinkResultDialogVisible.value) return
      if (!storageConfigStore.permission.pathLink) return
      files.forEach((_, index) => {
        if (dataList.value[index]) dataList.value[index].pathLink = pathLinks[index]
      })
      pathLinkReady.value = files.length === 1 ? !!dataList.value[0]?.pathLink : true
    } finally {
      if (requestId === pathLinkRequestId) pathLinkLoading.value = false
    }
    if (requestId === pathLinkRequestId && files.length === 1 && dataList.value[0]?.pathLink) {
      await refreshSingleQrCode('pathLink', dataList.value[0].pathLink)
    }
  }
  const generateShortLinks = async (files: FileItem[]) => {
    const requestId = ++shortLinkRequestId
    shortLinkLoading.value = true
    try {
      const shortLinks = await batchGetShortLink(files)
      if (requestId !== shortLinkRequestId || !generateLinkResultDialogVisible.value) return
      if (!storageConfigStore.permission.shortLink) return
      files.forEach((_, index) => {
        if (dataList.value[index]) dataList.value[index].shortLink = shortLinks[index]
      })
      shortLinkReady.value = files.length === 1 ? !!dataList.value[0]?.shortLink : true
    } finally {
      if (requestId === shortLinkRequestId) shortLinkLoading.value = false
    }
    if (requestId === shortLinkRequestId && files.length === 1 && dataList.value[0]?.shortLink) {
      await refreshSingleQrCode('shortLink', dataList.value[0].shortLink)
    }
  }
  const regenerateSingleFileQrCodes = async () => {
    if (!generateLinkResultDialogVisible.value || !isSingleFile.value || !dataList.value[0]) return
    const item = dataList.value[0]
    const tasks: Promise<void>[] = []
    if (item.pathLink) tasks.push(refreshSingleQrCode('pathLink', item.pathLink))
    if (item.shortLink) tasks.push(refreshSingleQrCode('shortLink', item.shortLink))
    await Promise.all(tasks)
  }
  const handleGenerateShortLink = async () => {
    if (isSingleFile.value) {
      const valid = await linkConfigFormRef.value?.validate()
      if (!valid) return
    }
    if (isSingleFile.value && shortLinkReady.value) shortLinkReady.value = false
    await generateShortLinks(selectedLinkFiles.value)
  }
  const backToSingleConfig = () => {
    shortLinkReady.value = false
    if (dataList.value[0]) {
      dataList.value[0].shortLink = undefined
      dataList.value[0].shortLinkQrCode = undefined
    }
    nextTick(() => linkConfigFormRef.value?.clearValidate())
  }
  const copyText = (text: string) => {
    const matched = dataList.value.find((row) => row.pathLink === text || row.shortLink === text)
    const label = !matched ? '链接' : matched.pathLink === text ? '直链' : '短链'
    return copyToClipboard(text, `${label}已复制`)
  }
  const copySingleLinkInfo = () => {
    if (!data.value) return
    const lines = [`文件：${data.value.name}`]
    if (showPathLink.value && data.value.pathLink) lines.push(`直链：${data.value.pathLink}`)
    if (showShortLink.value && data.value.shortLink) {
      lines.push(`短链：${data.value.shortLink}`)
      if (currentExpireTimeLabel.value) lines.push(`短链有效期：${currentExpireTimeLabel.value}`)
    }
    copyToClipboard(lines.join('\n'), '链接信息已复制')
  }
  const batchCopyLinks = (field: 'pathLink' | 'shortLink') => {
    copyToClipboard(
      dataList.value
        .map((row) => row[field])
        .filter(Boolean)
        .join('\n'),
      field === 'pathLink' ? '全部直链已复制' : '全部短链已复制'
    )
  }
  const exportExcel = async () => {
    try {
      const writeXlsxFile = (await loadWriteExcelFile()) as (
        _data: unknown[],
        _options: unknown
      ) => Promise<void>
      const fileName = `${formatLocalDateTime(new Date())} ZFile 直链导出.xlsx`
      const sheetData = dataList.value.map((item) => {
        const row: Record<string, string> = { 文件名: item.name }
        if (showPathLink.value) row['直链'] = item.pathLink || ''
        if (showShortLink.value) row['短链'] = item.shortLink || ''
        return row
      })
      const schema: Array<{
        column: string
        type: typeof String
        value: (_row: Record<string, string>) => string
        width: number
      }> = [{ column: '文件名', type: String, value: (row) => row['文件名'], width: 50 }]
      if (showPathLink.value) {
        schema.push({ column: '直链', type: String, value: (row) => row['直链'], width: 80 })
      }
      if (showShortLink.value) {
        schema.push({ column: '短链', type: String, value: (row) => row['短链'], width: 50 })
      }
      await writeXlsxFile(sheetData, { schema, sheet: 'Sheet1', fileName })
    } catch (error: unknown) {
      toast.error('导出失败：' + (error as Error).message)
    }
  }
  const openShortLinkExpirationSettings = () => {
    router.push({ path: '/admin/download-link/setting', query: { tab: 'short' } })
  }
  const resetState = () => {
    pathLinkRequestId++
    shortLinkRequestId++
    pathQrRequestId++
    shortQrRequestId++
    pathLinkReady.value = false
    shortLinkReady.value = false
    pathLinkLoading.value = false
    shortLinkLoading.value = false
    pathQrLoading.value = false
    shortQrLoading.value = false
  }
  const handleClose = () => {
    closeGenerateLinkResultDialog()
    resetState()
  }

  watch(generateLinkResultDialogVisible, async (visible) => {
    if (!visible) return
    resetState()
    const files = selectedLinkFiles.value
    if (!files.length) {
      toast.warning('请至少选择一个文件')
      return
    }
    if (!storageConfigStore.permission.link) {
      toast.error('没有权限生成直链或短链')
      return
    }
    initFileList(files)
    const times = expireTimeOptions.value
    generateLinkFormData.expireTime = times.length ? times[0].seconds : null
    if (showPathLink.value) await generatePathLinks(files)
  })

  watch(backgroundImage, async () => {
    try {
      await regenerateSingleFileQrCodes()
    } catch (error) {
      console.error('[GenerateLink] 单文件二维码背景图样式重建失败', error)
    }
  })

  return {
    backToSingleConfig,
    batchCopyLinks,
    copySingleLinkInfo,
    copyText,
    currentExpireTimeLabel,
    data,
    dataList,
    dialogClass,
    dialogTitle,
    dialogTop,
    expireTimeOptions,
    exportExcel,
    formatExpireLabel,
    generateLinkFormData,
    generateLinkResultDialogVisible,
    handleClose,
    handleGenerateShortLink,
    hasAnyReady,
    isSingleFile,
    linkConfigFormRef,
    listLoading,
    multiFileHeaderIcons,
    multiFileHiddenIconCount,
    multiFileHintText,
    needShortLinkConfig,
    openShortLinkExpirationSettings,
    pathLinkLoading,
    pathLinkReady,
    pathQrLoading,
    selectedFileTotalSizeText,
    selectedFileTypeSummary,
    selectedLinkFileCount,
    shortLinkLoading,
    shortLinkReady,
    shortQrLoading,
    showDialogFooter,
    showPathLink,
    showShortLink,
    singleHeaderTitle,
    singleResultLoading,
    singleResultReady,
    singleStep,
    singleSubmitLabel,
    storageConfigStore,
  }
}
