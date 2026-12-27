import { concatPath, buildShareBasePath } from '~/utils'
import useRouterData from '~/composables/useRouterData'
import {
  buildTableOperator,
  type TableOperatorOptions,
  type TableRow,
  type TableOperator,
} from '~/composables/file/useTableOperator'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import useFileContextMenu from '~/composables/file/useFileContextMenu'
import useFilePreview from '~/composables/file/useFilePreview'
import useShareActions from '~/composables/file/useShareActions'
import useFileSelect from '~/composables/file/useFileSelect'
import useShareData from '~/composables/share/useShareData'
import useStorageConfigStore from '~/stores/storage-config'
import { normalizeRouteValue } from '~/utils/route-value'

interface ShareTableRow extends TableRow {
  preview?: boolean | null
  fileType?: string
}

const fileDataStore = useFileDataStore()
const { contextMenuTargetFile, contextMenuTargetBlank } = useFileContextMenu()
const { previewFile, downloadFile } = useShareActions()
const { openPreviewPage } = useFilePreview()
const { clearSelection } = useFileSelect()
const { sharePassword } = useShareData()
const storageConfigStore = useStorageConfigStore()

export interface ShareTableOperator extends TableOperator {
  openRow: (_row: ShareTableRow) => void
}

export default function useShareTableOperator(options?: TableOperatorOptions): ShareTableOperator {
  const { routeRef, routerRef } = useRouterData()
  const shareKey = computed(() => normalizeRouteValue(routeRef.value?.params?.shareKey, ''))

  const getCurrentPath = () => {
    return normalizeRouteValue(routeRef.value?.query?.path, '/') || '/'
  }

  const openRow = (row: ShareTableRow) => {
    if (!row?.name) return

    if (contextMenuTargetFile.value === true || contextMenuTargetBlank.value === true) {
      return
    }

    const pwd = normalizeRouteValue(sharePassword?.value || routeRef.value?.query?.pwd, '')
    const currentPath = getCurrentPath()

    if (row.type === 'FOLDER') {
      const newPath = concatPath(currentPath === '/' ? '' : currentPath, row.name)
      routerRef.value?.push({
        path: buildShareBasePath(shareKey.value),
        query: { ...(routeRef.value?.query || {}), path: newPath, pwd },
      })
      return
    }

    if (row.type === 'BACK') {
      const parts = (currentPath || '/').split('/').filter(Boolean)
      parts.pop()
      const parentPath = '/' + parts.join('/')
      routerRef.value?.push({
        path: buildShareBasePath(shareKey.value),
        query: {
          ...(routeRef.value?.query || {}),
          path: parentPath === '//' ? '/' : parentPath,
          pwd,
        },
      })
      return
    }

    const permissions = storageConfigStore.folderConfig?.permission || {}
    const canPreviewType = row.preview === true || Boolean(row.fileType)
    const allowPreview = permissions.preview
    const allowDownload = permissions.download

    if (!allowPreview && !allowDownload) {
      return
    }

    fileDataStore.updateCurrentClickRow(row as FileListItem)

    if (canPreviewType && allowPreview) {
      previewFile(row)
    } else if (!openPreviewPage(row) && allowDownload) {
      downloadFile(row)
      clearSelection()
    }
  }

  return {
    ...buildTableOperator(openRow, {
      ...options,
      viewMode: 'share',
    }),
    openRow,
  }
}
