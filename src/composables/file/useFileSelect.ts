import { computed, ref, shallowRef, unref, watch, type MaybeRef } from 'vue'
import { devLog } from '~/utils/debug-log'
import type { FileListItem } from '~/stores/file-data'
import useFileLoading from '~/composables/file/useFileLoading'

export interface ActiveFileViewOptions {
  type: string
  mode?: 'normal' | 'share' | string
  selectableItems?: MaybeRef<FileItem[]>
  openRow?: (row: FileItem) => void
  allowShortcuts?: () => boolean
}

interface ActiveFileViewContext extends ActiveFileViewOptions {
  token: symbol
}

const { isNavigationTarget } = useFileLoading()

const selectRows = ref<FileItem[]>([])
const anchorRow = ref<FileItem | null>(null)
const activeView = shallowRef<ActiveFileViewContext | null>(null)

export const asFileItem = (item: FileListItem) => item as unknown as FileItem

export const checkSelectable = (row?: { type?: string } | null) => {
  return row?.type === 'FILE' || row?.type === 'FOLDER'
}

export const selectableFileItems = (rows: FileListItem[]) =>
  rows.filter(checkSelectable).map(asFileItem)

type FileIdentity = Pick<FileListItem, 'type' | 'name' | 'path'>

export const isSameFileItem = (left?: FileIdentity | null, right?: FileIdentity | null) => {
  if (!left || !right) return false
  if (left === right) return true
  return left.type === right.type && left.name === right.name && left.path === right.path
}

export const selectionKey = (item: FileIdentity) =>
  JSON.stringify([item.type, item.path, item.name])
const selectedKeys = computed(() => new Set(selectRows.value.map(selectionKey)))
export const isSelected = (row: FileIdentity) => selectedKeys.value.has(selectionKey(row))

export const mergeFileSelection = (base: FileItem[], additions: FileItem[]) => {
  const keys = new Set(base.map(selectionKey))
  const result = [...base]
  for (const item of additions) {
    const key = selectionKey(item)
    if (!keys.has(key)) {
      keys.add(key)
      result.push(item)
    }
  }
  return result
}

const activeSelectableItems = computed<FileItem[]>(() => {
  const items = activeView.value?.selectableItems ? unref(activeView.value.selectableItems) : []
  if (!Array.isArray(items)) {
    return []
  }
  return items.filter(checkSelectable)
})

const syncAnchorRow = (selection: FileItem[]) => {
  if (!Array.isArray(selection) || selection.length === 0) {
    anchorRow.value = null
    return
  }

  if (!anchorRow.value || !selectedKeys.value.has(selectionKey(anchorRow.value))) {
    anchorRow.value = selection[selection.length - 1] || null
  }
}

watch(selectRows, syncAnchorRow)

const findSelectableIndex = (target?: FileItem | null) => {
  if (!target) {
    return -1
  }
  return activeSelectableItems.value.findIndex((item) => isSameFileItem(item, target))
}

export default function useFileSelect() {
  const retainVisibleSelection = (items: FileIdentity[]) => {
    if (!selectRows.value.length) return
    const visibleKeys = new Set(items.map(selectionKey))
    const visibleSelection = selectRows.value.filter((item) => visibleKeys.has(selectionKey(item)))
    if (visibleSelection.length !== selectRows.value.length) selectRows.value = visibleSelection
  }

  const registerActiveView = (options: ActiveFileViewOptions) => {
    const token = Symbol(options.type || 'file-view')
    activeView.value = {
      ...options,
      token,
    }

    retainVisibleSelection(activeSelectableItems.value)

    devLog('file-select', 'register-view', {
      type: options.type,
      mode: options.mode || 'normal',
    })

    return () => {
      if (activeView.value?.token !== token) {
        return
      }
      activeView.value = null
      devLog('file-select', 'unregister-view', {
        type: options.type,
        mode: options.mode || 'normal',
      })
    }
  }

  const selectRowsChange = (selection: FileItem[], options?: { anchor?: FileItem | null }) => {
    selectRows.value = Array.isArray(selection) ? selection : []
    if (options && Object.prototype.hasOwnProperty.call(options, 'anchor')) {
      anchorRow.value = options.anchor || null
    }
  }

  const clearSelection = () => {
    selectRowsChange([], { anchor: null })
  }

  const toggleRowSelection = (row: FileItem, selected?: boolean) => {
    if (!checkSelectable(row)) {
      return
    }

    const currentSelection = selectRows.value
    const wasSelected = isSelected(row)
    const shouldSelect = selected ?? !wasSelected

    if (shouldSelect) {
      if (!wasSelected) {
        selectRows.value = [...currentSelection, row]
      }
      anchorRow.value = row
      return
    }

    if (wasSelected) {
      const nextSelection = currentSelection.filter((item) => !isSameFileItem(item, row))
      selectRows.value = nextSelection
      syncAnchorRow(nextSelection)
    }
  }

  const toggleAllSelection = () => {
    const selectableItems = activeSelectableItems.value
    const shouldClear = selectableItems.every(isSelected)
    const nextSelection = shouldClear ? [] : [...selectableItems]
    selectRowsChange(nextSelection, { anchor: nextSelection[nextSelection.length - 1] || null })
  }

  const rangeSelect = (row: FileItem) => {
    if (!checkSelectable(row)) {
      return selectRows.value
    }

    const currentIndex = findSelectableIndex(row)
    if (currentIndex === -1) {
      return selectRows.value
    }

    let anchorIndex = findSelectableIndex(anchorRow.value)
    if (anchorIndex === -1 && selectRows.value.length > 0) {
      anchorIndex = findSelectableIndex(selectRows.value[selectRows.value.length - 1])
    }

    if (anchorIndex === -1) {
      toggleRowSelection(row, true)
      return selectRows.value
    }

    const start = Math.min(anchorIndex, currentIndex)
    const end = Math.max(anchorIndex, currentIndex)
    const rangeItems = activeSelectableItems.value.slice(start, end + 1)
    const nextSelection = mergeFileSelection(selectRows.value, rangeItems)

    selectRowsChange(nextSelection, { anchor: row })
    return nextSelection
  }

  const tableRowClassName = ({
    row,
    rowIndex,
  }: {
    row: FileItem & { index?: number; __groupHeader?: boolean }
    rowIndex: number
  }) => {
    row.index = rowIndex
    // 行类型 hook：供自定义 CSS / 自动化测试按类型选中；同时被卡片视图复用
    const typeClass = row.__groupHeader
      ? 'zf-file-row--group-header'
      : row.type === 'FOLDER'
        ? 'zf-file-row--folder'
        : row.type === 'BACK'
          ? 'zf-file-row--back'
          : 'zf-file-row--file'
    const openingClass = isNavigationTarget(row) ? ' zf-file-row--opening' : ''
    return `zf-file-row ${typeClass}${openingClass}`
  }

  const selectRow = computed(() => {
    if (selectRows.value.length > 0) {
      return selectRows.value[selectRows.value.length - 1]
    }
    return null
  })

  const selectFiles = computed(() => {
    return selectRows.value.filter((row) => row.type === 'FILE')
  })

  const selectFolders = computed(() => {
    return selectRows.value.filter((row) => row.type === 'FOLDER')
  })

  const selectStatistics = computed(() => {
    const selectRowsLength = selectRows.value.length
    const selectFilesLength = selectFiles.value.length
    const selectFoldersLength = selectFolders.value.length

    const isSelected = selectRowsLength > 0
    const isSingleSelect = selectRowsLength === 1
    const isMultiSelect = selectRowsLength > 1
    const isAllFile = selectFilesLength === selectRowsLength
    const isAllFolder = selectFoldersLength === selectRowsLength
    const isSingleSelectFile = isSingleSelect && selectFilesLength === 1
    const isSingleSelectFolder = isSingleSelect && selectFoldersLength === 1

    return {
      isSelected,
      isSingleSelect,
      isMultiSelect,
      isAllFile,
      isAllFolder,
      isSingleSelectFile,
      isSingleSelectFolder,
    }
  })

  return {
    registerActiveView,
    retainVisibleSelection,
    checkSelectable,
    tableRowClassName,
    selectedKeys,
    selectRowsChange,
    selectRow,
    selectRows,
    selectFiles,
    selectFolders,
    selectStatistics,
    clearSelection,
    toggleRowSelection,
    toggleAllSelection,
    rangeSelect,
    isSelected,
    anchorRow,
    activeView,
    activeSelectableItems,
  }
}
