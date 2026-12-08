import useFileDownload from './file-operator/useFileDownload'
import { getExtension } from '~/extensions/registry'
import type { FileDownloadRequest } from '~/types/extension'
import type { DownloadRow } from '~/types/file-operator'
import useFileSelect from '~/composables/file/useFileSelect'
import useRouterData from '~/composables/useRouterData'
import useFileNewFolder from './file-operator/useFileNewFolder'
import useFileNewFile from './file-operator/useFileNewFile'
import useFileRename from './file-operator/useFileRename'
import useFileMoveAndCopy from './file-operator/useFileMoveAndCopy'
import useFileDelete from './file-operator/useFileDelete'

export default function useFileOperator() {
  const { downloadSingleFile } = useFileDownload()
  const { selectRows } = useFileSelect()
  const { storageKey, currentPath } = useRouterData()
  const batchDownload = getExtension('fileBatchDownload')?.()
  const downloadRequest = (rows?: DownloadRow[] | null): FileDownloadRequest => ({
    rows: [...((rows?.length ? rows : selectRows.value) as DownloadRow[])],
    storageKey: storageKey.value,
    currentPath: currentPath.value,
  })
  const batchDownloadFiles = (rows?: DownloadRow[] | null) =>
    batchDownload?.batchDownloadFiles(downloadRequest(rows))
  const packageDownloadFiles = (rows?: DownloadRow[] | null) =>
    batchDownload?.packageDownloadFiles(downloadRequest(rows))
  const { newFolder } = useFileNewFolder()
  const { newFile } = useFileNewFile()
  const { rename } = useFileRename()
  const { moveTo, copyTo } = useFileMoveAndCopy()
  const { batchDelete } = useFileDelete()

  return {
    downloadSingleFile,
    batchDownloadFiles,
    packageDownloadFiles,
    rename,
    newFolder,
    newFile,
    moveTo,
    copyTo,
    batchDelete,
  }
}
