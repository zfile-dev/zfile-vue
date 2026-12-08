import { computed, ref, watch, type ComputedRef } from 'vue'
import { useMousePressed } from '@vueuse/core'
import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
import useFileDataStore from '~/stores/file-data'
import useFileData from '~/composables/file/useFileData'
import useFileLoading from '~/composables/file/useFileLoading'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileViewSelection from '~/composables/file/useFileViewSelection'

export interface TableRow {
  name?: string
  path?: string
  url?: string
  size?: number
  time?: string
  type?: string
  icon?: string
  index?: number
  fileType?: string
  preview?: boolean | null
  availablePreviewers?: Array<{ key: string; label?: string }>
  [key: string]: unknown
}

interface TableEventLike {
  type?: string
  buttons?: number
  preventDefault?: () => void
  ctrlKey?: boolean
  metaKey?: boolean
  shiftKey?: boolean
  altKey?: boolean
}

interface TableCellColumnLike {
  [key: string]: unknown
}

export interface TableOperator {
  tableClickRow: (_row: TableRow, _event?: TableEventLike, selectionColumn?: boolean) => void
  tableDbClickRow: (_row: TableRow) => void
  tableHoverRow: (
    _row: TableRow,
    _column: TableCellColumnLike,
    _cell: HTMLElement,
    _event: TableEventLike
  ) => void
  tableLeaveRow: (
    _row: TableRow,
    _column: TableCellColumnLike,
    _cell: HTMLElement,
    _event: TableEventLike
  ) => void
}

type OpenRowHandler = (_row: TableRow) => void

export interface TableOperatorOptions {
  getSelectableRows?: () => TableRow[]
  viewType?: string
  viewMode?: 'normal' | 'share' | string
  allowShortcuts?: () => boolean
}

const { effective: interactionEffective } = useFileInteractionConfig()
const fileDataStore = useFileDataStore()
const { openRow: openRowDefault } = useFileData()
const { skeletonLoading } = useFileLoading()
const { selectRows, selectRowsChange } = useFileSelect()

const debugTableSelection = (action: string, extra: Record<string, unknown> = {}) => {
  if (import.meta.env.DEV) {
    console.debug(`[表格选择] ${action}`, extra)
  }
}

const toFileItemRef = (row: TableRow): FileItem => {
  return row as unknown as FileItem
}

const isSelectableRow = (row: TableRow | null | undefined): boolean => {
  return row?.type === 'FILE' || row?.type === 'FOLDER'
}

const getDefaultSelectableRows = (): TableRow[] => {
  return (fileDataStore.fileList || []).filter((item) =>
    isSelectableRow(item as TableRow)
  ) as TableRow[]
}

const getSelectableRows = (options?: TableOperatorOptions): TableRow[] => {
  const rows = options?.getSelectableRows?.()
  if (Array.isArray(rows)) {
    return rows.filter((item) => isSelectableRow(item))
  }
  return getDefaultSelectableRows()
}

const isSameRow = (
  left: TableRow | null | undefined,
  right: TableRow | null | undefined
): boolean => {
  if (!left || !right) return false
  if (left === right) return true
  return left.type === right.type && left.name === right.name && left.path === right.path
}

const findSelectableRowIndex = (
  targetRow: TableRow | null | undefined,
  selectableRows: TableRow[]
): number => {
  if (!targetRow || !isSelectableRow(targetRow)) {
    return -1
  }
  return selectableRows.findIndex((item) => isSameRow(item, targetRow))
}

const startDragClickIndex = ref(-1)
const endDragClickIndex = ref(-1)
const dragAppendMode = ref(false)
const dragBaseSelection = ref<FileItem[]>([])
const { pressed } = useMousePressed()

const resetDragSelectionState = () => {
  startDragClickIndex.value = -1
  endDragClickIndex.value = -1
  dragAppendMode.value = false
  dragBaseSelection.value = []
}

const includesSelectionRow = (selection: FileItem[], row: TableRow) => {
  return selection.some((item) => isSameRow(item as unknown as TableRow, row))
}

const resolveLinearDragSelection = (
  rows: TableRow[],
  anchorIndex: number,
  currentIndex: number
): FileItem[] => {
  const start = Math.min(anchorIndex, currentIndex)
  const end = Math.max(anchorIndex, currentIndex)
  const rangeItems = rows.slice(start, end + 1).map((item) => toFileItemRef(item))

  if (!dragAppendMode.value) {
    return rangeItems
  }

  const nextSelection = [...dragBaseSelection.value]
  for (const item of rangeItems) {
    if (!includesSelectionRow(nextSelection, item as unknown as TableRow)) {
      nextSelection.push(item)
    }
  }
  return nextSelection
}

watch(
  () => pressed.value,
  (value, oldValue) => {
    if (value === false && oldValue === true) {
      resetDragSelectionState()
    }
  }
)

export function buildTableOperator(
  openRow: OpenRowHandler,
  options?: TableOperatorOptions
): TableOperator {
  const selectableRows = computed(() => getSelectableRows(options))
  const { onItemClick, onItemDoubleClick } = useFileViewSelection<TableRow & FileItem>({
    viewType: options?.viewType || 'table',
    viewMode: options?.viewMode || 'normal',
    selectableItems: selectableRows as unknown as ComputedRef<(TableRow & FileItem)[]>,
    openItem: (row) => openRow(row),
    allowShortcuts: options?.allowShortcuts,
    isDisabled: skeletonLoading,
  })

  const tableClickRow = (row: TableRow, event?: TableEventLike, selectionColumn = false) => {
    if (!row) {
      return
    }

    if (event === undefined) {
      openRow(row)
      return
    }

    const isClickSelection = selectionColumn || event.type === 'selection'
    const clickMode =
      row?.type === 'FILE'
        ? interactionEffective.value.fileClickMode
        : interactionEffective.value.folderClickMode

    onItemClick(row as TableRow & FileItem, event, {
      isSelectionTrigger: isClickSelection,
      openOnPlainClick: !isClickSelection && clickMode === 'click',
    })
  }

  const tableDbClickRow = (row: TableRow) => {
    if (skeletonLoading.value) {
      return
    }
    onItemDoubleClick(row as TableRow & FileItem)
  }

  const tableHoverRow = (
    row: TableRow,
    _column: TableCellColumnLike,
    _cell: HTMLElement,
    event: TableEventLike
  ) => {
    if (event.buttons === 1 && startDragClickIndex.value !== -1) {
      const rows = selectableRows.value
      const newEndDragClickIndex = findSelectableRowIndex(row, rows)
      if (newEndDragClickIndex === -1) {
        return
      }

      const nextSelection = resolveLinearDragSelection(
        rows,
        startDragClickIndex.value,
        newEndDragClickIndex
      )
      endDragClickIndex.value = newEndDragClickIndex
      selectRowsChange(nextSelection, {
        anchor: rows[newEndDragClickIndex] as unknown as FileItem,
      })

      const start = Math.min(startDragClickIndex.value, newEndDragClickIndex)
      const end = Math.max(startDragClickIndex.value, newEndDragClickIndex)
      debugTableSelection('拖拽连续选择', {
        anchor: startDragClickIndex.value,
        start,
        end,
        count: end - start + 1,
        append: dragAppendMode.value,
      })
    }
  }

  const tableLeaveRow = (
    row: TableRow,
    _column: TableCellColumnLike,
    _cell: HTMLElement,
    event: TableEventLike
  ) => {
    if (event.buttons === 1 && startDragClickIndex.value === -1) {
      const dragStartIndex = findSelectableRowIndex(row, selectableRows.value)
      if (dragStartIndex === -1) {
        return
      }

      startDragClickIndex.value = dragStartIndex
      endDragClickIndex.value = dragStartIndex
      dragAppendMode.value = Boolean(event.altKey)
      dragBaseSelection.value = dragAppendMode.value ? [...selectRows.value] : []
      debugTableSelection('开始拖拽选择', {
        index: dragStartIndex,
        name: row.name,
        append: dragAppendMode.value,
        baseCount: dragBaseSelection.value.length,
      })
    }
  }

  return {
    tableClickRow,
    tableDbClickRow,
    tableHoverRow,
    tableLeaveRow,
  }
}

export default function useTableOperator(options?: TableOperatorOptions): TableOperator {
  return buildTableOperator(openRowDefault as OpenRowHandler, options)
}
