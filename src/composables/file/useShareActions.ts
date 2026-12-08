import { concatPath, getFileType, buildShareBasePath } from '~/utils'
import { resolveShareFileDownloadUrl } from '~/api/home/share'
import { copyDownloadLinks } from '~/composables/file/useDownloadHelper'
import { getExtension } from '~/extensions/registry'
import type { ShareDownloadRequest } from '~/types/extension'
import useDownloadLog from '~/composables/file/useDownloadLog'
import useRouterData from '~/composables/useRouterData'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import useFilePreview from '~/composables/file/useFilePreview'
import useShareData from '~/composables/share/useShareData'
import useStorageConfigStore from '~/stores/storage-config'
import MessageBox from '~/components/messageBox/messageBox'
import { normalizeRouteValue } from '~/utils/route-value'
import { escapeHtml } from '~/utils/html'
import { downloadFileUrl } from '~/utils/download'

interface SharePreviewer {
  key: string
}

export interface ShareActionRow {
  name?: string
  path?: string
  type?: string
  fileType?: string
  url?: string
  downloadUrl?: string | null
  availablePreviewers?: SharePreviewer[]
  [key: string]: unknown
}

export interface ShareFileListResponse {
  fileItemList?: ShareActionRow[]
}

const { routeRef, routerRef } = useRouterData()
const fileDataStore = useFileDataStore()
const { openWithPreviewer } = useFilePreview()
const { sharePassword, bindShareFolderPassword } = useShareData()
const storageConfigStore = useStorageConfigStore()

export default function useShareActions() {
  const { reportShareDownload } = useDownloadLog()
  const reportShareDownloadWithFiles = reportShareDownload as (..._args: unknown[]) => void

  const shareKey = () => normalizeRouteValue(routeRef.value?.params?.shareKey, '')
  const pwd = () => normalizeRouteValue(sharePassword?.value || routeRef.value?.query?.pwd, '')
  const currentPath = () => normalizeRouteValue(routeRef.value?.query?.path, '/') || '/'

  const debugSharePreview = (action: string, extra: Record<string, unknown> = {}) => {
    if (import.meta.env.DEV) {
      console.debug(`[分享预览] ${action}`, extra)
    }
  }

  const resolvePreviewerKey = (row: ShareActionRow): string | undefined => {
    if (!row?.name) {
      return undefined
    }

    if (row.fileType) {
      return row.fileType
    }

    const fallbackPreviewer = row.availablePreviewers?.[0]?.key
    if (fallbackPreviewer) {
      return fallbackPreviewer
    }

    const guessedFileType = getFileType(row.name)
    if (guessedFileType) {
      debugSharePreview('fallback:getFileType', { name: row.name, guessedFileType })
    }
    return guessedFileType
  }

  const buildDownloadUrl = (row: ShareActionRow): string => {
    return resolveShareFileDownloadUrl(row?.url)
  }

  const shareBatchDownload = getExtension('shareBatchDownload')?.({
    buildDownloadUrl,
    reportShareDownloadWithFiles,
  })
  const shareDownloadRequest = (rows: ShareActionRow[]): ShareDownloadRequest => ({
    rows: [...rows],
    shareKey: shareKey(),
    password: pwd(),
    folderPassword: bindShareFolderPassword(),
    currentPath: currentPath(),
  })
  const batchDownload = (rows: ShareActionRow[]) =>
    shareBatchDownload?.batchDownload(shareDownloadRequest(rows))
  const packageDownload = (rows: ShareActionRow[] = []) =>
    shareBatchDownload?.packageDownload(shareDownloadRequest(rows))

  const openFolder = (row: ShareActionRow) => {
    if (!row?.name) {
      return
    }
    const base = buildShareBasePath(shareKey())
    const cur = currentPath()
    const newPath = concatPath(cur === '/' ? '' : cur, row.name)
    routerRef.value?.push({
      path: base,
      query: { ...(routeRef.value?.query || {}), path: newPath, pwd: pwd() },
    })
  }

  const previewFile = (row: ShareActionRow) => {
    const url = buildDownloadUrl(row)
    const rowWithUrl = { ...row, url }
    fileDataStore.updateCurrentClickRow(rowWithUrl as FileListItem)

    const previewerKey = resolvePreviewerKey(row)
    if (previewerKey) {
      debugSharePreview('openWithPreviewer', { name: row.name, previewerKey })
      return openWithPreviewer(rowWithUrl, previewerKey)
    }

    debugSharePreview('fallback:download', { name: row?.name, url })
    window.open(url, '_blank')
  }

  const downloadFile = (row: ShareActionRow) => {
    const url = buildDownloadUrl(row)
    if (!url) {
      return
    }

    const globalConfig = storageConfigStore.globalConfig || {}
    const normalConfirmEnabled = globalConfig.enableNormalDownloadConfirm !== false

    const performDownload = () => {
      reportShareDownloadWithFiles(shareKey(), concatPath(row.path, row.name), 'share', 1, [
        row.name || '',
      ])
      downloadFileUrl(
        url,
        row.name ?? '',
        resolveShareFileDownloadUrl(row.downloadUrl ?? undefined)
      )
    }

    if (!normalConfirmEnabled) {
      performDownload()
      return
    }

    const confirmMsg = `是否确认下载文件 <span class="text-zp">${escapeHtml(row.name ?? '')}</span> ？`
    MessageBox.confirm(confirmMsg, '下载文件', {
      dangerouslyUseHTMLString: true,
      confirmButtonText: '下载',
      cancelButtonText: '取消',
      type: 'info',
    }).then(performDownload, () => {})
  }

  const copyDownloadLink = async (rowOrRows: ShareActionRow | ShareActionRow[]) => {
    await copyDownloadLinks(Array.isArray(rowOrRows) ? rowOrRows : [rowOrRows], {
      buildUrl: buildDownloadUrl,
      emptyMsg: '请选择文件',
      errorMsg: '未获取到下载链接',
      successMsg: '下载链接已复制',
    })
  }

  return {
    openFolder,
    previewFile,
    downloadFile,
    batchDownload,
    packageDownload,
    copyDownloadLink,
  }
}
