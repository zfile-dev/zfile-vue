import { onBeforeUnmount, onMounted } from 'vue'
import { copyToClipboard, removeDuplicateSeparator } from '~/utils'
import useFileOperator from '~/composables/file/useFileOperator'
import useFileSelect from '~/composables/file/useFileSelect'
import { allowFileViewShortcuts, hasEditableFocus } from '~/composables/file/useFileViewGuards'
import useFileDataStore from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'
import useFileData from '~/composables/file/useFileData'
import useFileSearch from '~/composables/file/useFileSearch'

type FileViewRow = Partial<FileItem> & {
  index?: number
  name?: string
  path?: string
}

const getRowName = (row: FileViewRow): string => {
  return typeof row.name === 'string' ? row.name : ''
}

const getRowPath = (row: FileViewRow): string => {
  return typeof row.path === 'string' ? row.path : ''
}

export default function useFileViewHotkeys() {
  const {
    activeView,
    activeSelectableItems,
    clearSelection,
    selectFiles,
    selectRow,
    selectRows,
    toggleAllSelection,
  } = useFileSelect()
  const { batchDelete, rename } = useFileOperator()
  const storageConfigStore = useStorageConfigStore()
  const fileDataStore = useFileDataStore()
  const { loadFile } = useFileData()
  const { showSearchResult, resetSearch } = useFileSearch()

  const debugShortcut = (action: string, extra: Record<string, unknown> = {}) => {
    if (import.meta.env.DEV) {
      console.debug(`[快捷键] ${action}`, extra)
    }
  }

  const getSelectionOrder = (row: FileViewRow): number => {
    const index = activeSelectableItems.value.findIndex((item) => {
      return (
        item === row || (item.type === row.type && item.name === row.name && item.path === row.path)
      )
    })

    if (index !== -1) {
      return index
    }

    if (typeof row.index === 'number') {
      return row.index
    }

    return Number.MAX_SAFE_INTEGER
  }

  const getOrderedSelection = (rows: FileViewRow[]) => {
    return [...rows].sort((a, b) => getSelectionOrder(a) - getSelectionOrder(b))
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || !allowFileViewShortcuts() || hasEditableFocus()) {
      return
    }

    if (e.key === 'Escape') {
      clearSelection()
      return
    }

    if (e.key?.toLowerCase() === 'a' && (e.metaKey || e.ctrlKey)) {
      if (activeSelectableItems.value.length === 0) {
        return
      }
      e.preventDefault()
      toggleAllSelection()
      return
    }

    if (e.key?.toLowerCase() === 'c' && (e.metaKey || e.ctrlKey) && e.shiftKey) {
      const rowList = getOrderedSelection(selectRows.value as FileViewRow[]).filter((item) => {
        return item?.name && item?.path !== null && item?.path !== undefined
      })

      if (rowList.length === 0) {
        return
      }

      e.preventDefault()
      const text = rowList
        .map((item) => removeDuplicateSeparator(`${getRowPath(item)}/${getRowName(item)}`))
        .join('\n')

      debugShortcut('复制路径', { count: rowList.length })
      copyToClipboard(text, `已复制 ${rowList.length} 个路径`)
      return
    }

    if (e.key?.toLowerCase() === 'c' && (e.metaKey || e.ctrlKey)) {
      const fileNameList = getOrderedSelection(selectFiles.value as FileViewRow[])
        .map((item) => getRowName(item))
        .filter(Boolean)

      if (fileNameList.length === 0) {
        return
      }

      e.preventDefault()
      debugShortcut('复制文件名', { count: fileNameList.length })
      copyToClipboard(fileNameList.join('\n'), `已复制 ${fileNameList.length} 个文件名`)
      return
    }

    if (e.key === 'Enter') {
      if (selectRows.value.length !== 1 || !selectRow.value) {
        return
      }
      e.preventDefault()
      debugShortcut('打开', {
        name: selectRow.value?.name,
        type: selectRow.value?.type,
      })
      activeView.value?.openRow?.(selectRow.value)
      return
    }

    if (e.key === 'F2') {
      if (activeView.value?.mode === 'share' || !storageConfigStore.permission.rename) {
        return
      }
      e.preventDefault()
      debugShortcut('重命名', {
        name: selectRow.value?.name,
        type: selectRow.value?.type,
      })
      rename()
      return
    }

    if (e.key === 'Delete' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      if (activeView.value?.mode === 'share' || !batchDelete || selectRows.value.length === 0) {
        return
      }
      e.preventDefault()
      batchDelete()
      return
    }

    if (e.key === 'Backspace') {
      if (showSearchResult.value) {
        e.preventDefault()
        resetSearch()
        loadFile()
        return
      }
      const backRow = fileDataStore.fileList[0] as FileItem | undefined
      if (backRow?.type !== 'BACK') {
        return
      }
      e.preventDefault()
      activeView.value?.openRow?.(backRow)
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeyDown, true)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeyDown, true)
  })
}
