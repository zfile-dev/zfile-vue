import { needsUrl } from './deferredUrls'
import { buildKkFileViewUrl } from '~/utils/models/path'
import useKkFileViewOptions from '~/composables/file/useKkFileViewOptions'

import useGlobalConfigStore from '~/stores/global-config'
import useStorageConfigStore from '~/stores/storage-config'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import useMarkdownResourceContext from '~/composables/file/useMarkdownResourceContext'
import useTextViewerDialog from '~/composables/file/useTextViewerDialog'
import usePdfViewerDialog from '~/composables/file/usePdfViewerDialog'
import useVideoPlayerDialog from '~/composables/file/useVideoPlayerDialog'
import useOfficeViewerDialog from '~/composables/file/useOfficeViewerDialog'
import useThreeDPreviewDialog from '~/composables/file/useThreeDPreviewDialog'
import useKkFileViewDialog from '~/composables/file/useKkFileViewDialog'
import useImagePreviewDialog from '~/composables/file/useImagePreviewDialog'
import useDownloadLog from '~/composables/file/useDownloadLog'
import useRouterData from '~/composables/useRouterData'
import { concatPath } from '~/utils'
import { previewLocation } from '~/utils/preview-page'
import useFileInteractionConfig from './useFileInteractionConfig'

interface PreviewRow {
  fileType?: string
  name?: string
  url?: string
  path?: string
  time?: string
}

const globalConfigStore = useGlobalConfigStore()
const storageConfigStore = useStorageConfigStore()
const fileDataStore = useFileDataStore()

const { open: openTextDialog } = useTextViewerDialog()
const { open: openPdfDialog } = usePdfViewerDialog()
const { open: openVideoDialog } = useVideoPlayerDialog()
const { open: openOfficeDialog } = useOfficeViewerDialog()
const { open: open3DDialog } = useThreeDPreviewDialog()
const { open: openKkFileViewDialog } = useKkFileViewDialog()
const { open: openImagePreviewDialog } = useImagePreviewDialog()

const getCurrentClickName = () => fileDataStore.currentClickRow.name || ''
const getCurrentClickUrl = () => fileDataStore.currentClickRow.url || ''

export default function useFilePreview() {
  const createMarkdownContext = useMarkdownResourceContext()
  const { getPreviewOptions } = useKkFileViewOptions()
  const { reportPreview } = useDownloadLog()
  const { storageKey, routeRef, routerRef, currentPath } = useRouterData()

  const reportPreviewLog = (row: PreviewRow) => {
    const filePath = concatPath(row.path, row.name)
    if (window.location.pathname.startsWith('/share/')) {
      const shareKey = routeRef.value?.params?.shareKey
      reportPreview(storageKey.value, Array.isArray(shareKey) ? shareKey[0] : shareKey, filePath)
    } else {
      reportPreview(storageKey.value, undefined, filePath)
    }
  }

  const openVideo = () => {
    openVideoDialog(getCurrentClickName())
  }

  const openAudio = () => {
    fileDataStore.updateAudioList(fileDataStore.filterFileByType('audio'))
  }

  const openImage = (row: PreviewRow) => {
    const images: Array<{ name: string; url?: string; thumbnailUrl?: string | null }> = []
    let currIndex = 0
    const imagePreviewMode = globalConfigStore.zfileConfig.imagePreview.mode
    if (imagePreviewMode === 'only') {
      if (row.name && row.url) {
        images.push({
          name: row.name,
          url: row.url,
        })
      }
    } else {
      fileDataStore.filterFileByType('image').forEach((image) => {
        if (!image.name || (!image.url && !needsUrl(image))) {
          return
        }
        if (row.name === image.name) {
          currIndex = images.length
        }
        images.push(image)
      })
    }

    openImagePreviewDialog({
      images,
      index: currIndex,
      source: window.location.pathname.startsWith('/share/') ? 'share' : 'file',
    })
  }

  const openText = () => {
    const row = fileDataStore.currentClickRow
    const context =
      /\.(md|markdown)$/i.test(getCurrentClickName()) && row.path !== undefined
        ? createMarkdownContext(concatPath(row.path, row.name))
        : undefined
    openTextDialog(getCurrentClickName(), getCurrentClickUrl(), context)
  }

  const openOffice = () => {
    openOfficeDialog(getCurrentClickName())
  }

  const openPdf = () => {
    openPdfDialog(getCurrentClickName(), getCurrentClickUrl())
  }

  const open3d = () => {
    open3DDialog(getCurrentClickName(), getCurrentClickUrl())
  }

  const openKkFileView = (row: PreviewRow) => {
    const globalConfig = storageConfigStore.globalConfig as Record<string, unknown>
    const kkFileViewUrl = String(globalConfig.kkFileViewUrl || '')
    const openMode = String(globalConfig.kkFileViewOpenMode || '')
    const finalUrl = buildKkFileViewUrl(row, kkFileViewUrl, getPreviewOptions())

    if (openMode === 'newTab') {
      if (!finalUrl) {
        console.warn('[kkFileView] 无法构建预览地址，已取消打开')
        return
      }
      window.open(finalUrl, '_blank')
      return
    }
    openKkFileViewDialog(row.name || '', row.url || '', row.path || '', row.time || '')
  }

  const openPreviewPage = (row: PreviewRow, key?: string) => {
    const route = routeRef.value
    const router = routerRef.value
    if (
      !router ||
      !route ||
      !row.name ||
      !storageConfigStore.folderConfig.permission.preview ||
      (key !== undefined && !constant.previewFileType.includes(key)) ||
      useFileInteractionConfig().effective.value.previewMode !== 'page'
    )
      return false

    const folder = row.path && row.path !== currentPath.value ? row.path : undefined
    void router.push(
      previewLocation(route, row.name, folder, key === row.fileType ? undefined : key)
    )
    return true
  }

  const openWithPreviewer = (row: PreviewRow, previewerKey: string) => {
    if (openPreviewPage(row, previewerKey)) return
    fileDataStore.updateCurrentClickRow(row as FileListItem)

    switch (previewerKey) {
      case 'video':
        openVideo()
        break
      case 'image':
        openImage(row)
        break
      case 'text':
        openText()
        break
      case 'audio':
        openAudio()
        break
      case 'office':
        openOffice()
        break
      case 'pdf':
        openPdf()
        break
      case 'three3d':
        open3d()
        break
      case 'kkfileview':
        openKkFileView(row)
        break
      default:
        console.warn('Unknown previewer:', previewerKey)
        return
    }

    reportPreviewLog(row)
  }

  return {
    openVideo,
    openText,
    openOffice,
    openImage,
    openAudio,
    openPdf,
    open3d,
    openKkFileView,
    openWithPreviewer,
    openPreviewPage,
    reportPreviewLog,
  }
}
