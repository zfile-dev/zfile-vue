import { computed, onBeforeUnmount, onMounted, unref, type MaybeRef } from 'vue'
import { useKeyModifier } from '@vueuse/core'
import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
import useFileSelect from '~/composables/file/useFileSelect'

interface SelectionEventLike {
  ctrlKey?: boolean
  metaKey?: boolean
  shiftKey?: boolean
  type?: string
}

export interface FileViewSelectionOptions<T extends FileItem = FileItem> {
  viewType: string
  viewMode?: 'normal' | 'share' | string
  selectableItems: MaybeRef<T[]>
  openItem: (item: T) => void
  allowShortcuts?: () => boolean
  isDisabled?: MaybeRef<boolean>
}

export interface FileViewClickOptions {
  openOnPlainClick?: boolean
  isSelectionTrigger?: boolean
}

export default function useFileViewSelection<T extends FileItem = FileItem>(
  options: FileViewSelectionOptions<T>
) {
  const {
    clearSelection,
    toggleRowSelection,
    rangeSelect,
    selectRows,
    isSelected,
    registerActiveView,
  } = useFileSelect()
  const { effective: interactionEffective } = useFileInteractionConfig()

  const metaState = useKeyModifier('Meta')
  const controlState = useKeyModifier('Control')
  const shiftState = useKeyModifier('Shift')

  const selectableItems = computed(() => {
    const items = unref(options.selectableItems)
    return Array.isArray(items) ? items : []
  })

  const disabled = computed(() => Boolean(unref(options.isDisabled)))

  const resolveModifier = (
    event: SelectionEventLike | undefined,
    key: 'ctrlKey' | 'metaKey' | 'shiftKey'
  ) => {
    if (typeof event?.[key] === 'boolean') {
      return Boolean(event[key])
    }

    if (key === 'shiftKey') {
      return shiftState.value
    }

    if (key === 'metaKey') {
      return metaState.value
    }

    return controlState.value
  }

  const isMultiSelectEvent = (event?: SelectionEventLike) => {
    return resolveModifier(event, 'ctrlKey') || resolveModifier(event, 'metaKey')
  }

  const isShiftSelectEvent = (event?: SelectionEventLike) => {
    return resolveModifier(event, 'shiftKey')
  }

  const resolveClickMode = (item: T) => {
    return item?.type === 'FILE'
      ? interactionEffective.value.fileClickMode
      : interactionEffective.value.folderClickMode
  }

  const shouldOpenOnPlainClickByConfig = (item: T) => {
    return resolveClickMode(item) === 'click'
  }

  const onItemClick = (
    item: T,
    event?: SelectionEventLike,
    clickOptions: FileViewClickOptions = {}
  ) => {
    if (!item || disabled.value) {
      return
    }

    const isSelectionTrigger = clickOptions.isSelectionTrigger === true
    const openOnPlainClick = clickOptions.openOnPlainClick ?? shouldOpenOnPlainClickByConfig(item)

    if (item.type === 'ROOT') {
      if (!isSelectionTrigger) options.openItem(item)
      return
    }

    if (isShiftSelectEvent(event)) {
      rangeSelect(item)
      return
    }

    if (isMultiSelectEvent(event)) {
      toggleRowSelection(item)
      return
    }

    if (!isSelectionTrigger && openOnPlainClick) {
      options.openItem(item)
      return
    }

    const isClickSelf = selectRows.value.length === 1 && isSelected(item)
    if (!isClickSelf && !isSelectionTrigger) {
      clearSelection()
    }

    toggleRowSelection(item)
  }

  const onItemDoubleClick = (item: T) => {
    if (!item || disabled.value || item.type === 'ROOT') {
      return
    }
    options.openItem(item)
  }

  const onBlankClick = (event: Event, itemSelector: string) => {
    const eventTarget = event.target
    if (eventTarget instanceof Element && eventTarget.closest(itemSelector)) {
      return
    }

    if (selectRows.value.length > 0) {
      clearSelection()
    }
  }

  let disposeActiveView: (() => void) | null = null

  onMounted(() => {
    disposeActiveView = registerActiveView({
      type: options.viewType,
      mode: options.viewMode || 'normal',
      selectableItems,
      openRow: (row) => options.openItem(row as T),
      allowShortcuts: options.allowShortcuts,
    })
  })

  onBeforeUnmount(() => {
    disposeActiveView?.()
    disposeActiveView = null
  })

  return {
    selectableItems,
    onItemClick,
    onItemDoubleClick,
    onBlankClick,
    shouldOpenOnPlainClickByConfig,
    resolveClickMode,
  }
}
