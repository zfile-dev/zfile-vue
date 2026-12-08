import type { DownloadRow } from '~/types/file-operator'
import useStorageConfigStore from '~/stores/storage-config'
import useRouterData from '~/composables/useRouterData'
import useFileSelect from '~/composables/file/useFileSelect'
import useDownloadLog from '~/composables/file/useDownloadLog'
import { removeDuplicateSeparator } from '~/utils'
import MessageBox from '~/components/messageBox/messageBox'
import { escapeHtml } from '~/utils/html'
import { downloadFileUrl } from '~/utils/download'

export default function useFileDownload() {
  const toast = useToast()
  const storageConfigStore = useStorageConfigStore()
  const { storageKey } = useRouterData()
  const { selectRows } = useFileSelect()
  const { reportFileDownload } = useDownloadLog()

  const downloadSingleFile = (row?: DownloadRow) => {
    if (storageConfigStore.folderConfig.permission.download === false) {
      return
    }

    const globalConfig = storageConfigStore.globalConfig || {}
    const selectedRows = (selectRows.value || []) as unknown as DownloadRow[]
    const hasRowParam = Boolean(row && row.name)
    if (!hasRowParam && selectedRows.length === 0) {
      toast.warning('请至少选择一个文件')
      return
    }

    let targetRow: DownloadRow | null = hasRowParam ? (row as DownloadRow) : null
    if (!targetRow && selectedRows.length === 1) {
      targetRow = selectedRows[0] || null
    }

    if (!targetRow?.name || !targetRow.url) {
      toast.warning('请至少选择一个文件')
      return
    }

    const normalConfirmEnabled = globalConfig.enableNormalDownloadConfirm !== false

    const performDownload = () => {
      console.log('进行指定文件下载, 文件:', targetRow)
      const filePath = removeDuplicateSeparator(`${targetRow.path || ''}/${targetRow.name}`)
      reportFileDownload(storageKey.value, filePath, 'file', 1, [targetRow.name as string])
      downloadFileUrl(targetRow.url as string, targetRow.name as string, targetRow.downloadUrl)
    }

    if (!normalConfirmEnabled) {
      performDownload()
      return
    }

    const confirmMsg = `是否确认下载文件 <span class="text-zp">${escapeHtml(targetRow.name)}</span> ？`
    MessageBox.confirm(confirmMsg, '下载文件', {
      dangerouslyUseHTMLString: true,
      confirmButtonText: '下载',
      cancelButtonText: '取消',
      type: 'info',
    }).then(performDownload, () => {})
  }

  return {
    downloadSingleFile,
  }
}
