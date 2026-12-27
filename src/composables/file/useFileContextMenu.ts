import useFileSelect from '~/composables/file/useFileSelect'
import useRouterData from '~/composables/useRouterData'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'
import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import { shouldShowStorageRoot } from '~/utils/root-view'
import { hasBlockingModalLayer } from '~/composables/useModalLayer'
import type { ContextMenuPosition } from '~/types/context-menu'

interface ContextMenuInstance {
  show: (position: ContextMenuPosition) => void
  hide: () => void
}

const { selectRows, clearSelection, toggleRowSelection } = useFileSelect()
const { storageKey, routeRef } = useRouterData()
const { storageList, mountTree } = useHeaderStorageList()
const fileDataStore = useFileDataStore()
const storageConfigStore = useStorageConfigStore()
const { contextMenuEnabled } = useFileInteractionConfig()

const contextMenuTargetFile = ref(false)
const contextMenuTargetBlank = ref(false)
const contextMenuRoot = computed(() => {
  const row = fileDataStore.currentRightClickRow
  return contextMenuTargetFile.value && row.type === 'ROOT' ? row : null
})

let contextMenuRef: ContextMenuInstance | null = null

const isBlankAreaTarget = (event: MouseEvent): boolean => {
  const parentDom = document.querySelector('[data-file-surface]')
  const eventTarget = event.target
  if (!parentDom || !(eventTarget instanceof Node)) {
    return false
  }
  if (!parentDom.contains(eventTarget)) {
    return false
  }
  return true
}

export default function useFileContextMenu() {
  const showFileMenu = (
    row?: FileListItem | Event,
    _column?: unknown,
    event?: MouseEvent | Event
  ) => {
    if (hasBlockingModalLayer('file-interaction')) {
      return
    }

    const inShare = Boolean(routeRef.value?.params?.shareKey)
    const isRootStoragePage =
      !storageKey.value &&
      (mountTree.value.enabled ||
        shouldShowStorageRoot(
          storageConfigStore.globalConfig?.rootViewMode,
          storageList.value.length
        ))
    if (!inShare && !storageKey.value && !isRootStoragePage) {
      return
    }

    let targetFileRow: FileListItem | null = null
    let targetBlank = false
    let targetEvent: MouseEvent | null = null

    if (row instanceof Event) {
      if (!(row instanceof MouseEvent)) {
        return
      }
      targetEvent = row
      if (!isBlankAreaTarget(targetEvent)) {
        return
      }
      targetBlank = true
    } else {
      if (!row || row.type === 'BACK') {
        return
      }
      targetFileRow = row
      if (!(event instanceof MouseEvent)) {
        return
      }
      targetEvent = event
    }

    targetEvent.preventDefault()
    targetEvent.stopPropagation()

    if (contextMenuEnabled.value !== true) {
      console.info('[contextmenu] disabled by actionMode', {
        device: typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'pc',
      })
      return
    }

    if (!contextMenuRef) {
      console.warn('[contextmenu] ref not ready, skip show')
      return
    }

    if (targetFileRow) {
      fileDataStore.updateCurrentRightClickRow(targetFileRow)

      if (!selectRows.value.includes(targetFileRow as unknown as FileItem)) {
        clearSelection()
        toggleRowSelection(targetFileRow as unknown as FileItem, true)
      }
      contextMenuTargetFile.value = true
    } else if (targetBlank) {
      contextMenuTargetBlank.value = true
    }

    contextMenuRef.show({
      top: targetEvent.clientY,
      left: targetEvent.clientX,
    })
  }

  const registerContextMenu = (contextMenu: ContextMenuInstance) => {
    contextMenuRef = contextMenu
  }

  const unregisterContextMenu = (contextMenu: ContextMenuInstance) => {
    if (contextMenuRef === contextMenu) {
      contextMenuRef = null
    }
  }

  const resetContextMenuTarget = () => {
    contextMenuTargetBlank.value = false
    contextMenuTargetFile.value = false
  }

  return {
    registerContextMenu,
    unregisterContextMenu,
    showFileMenu,
    resetContextMenuTarget,
    contextMenuTargetFile,
    contextMenuRoot,
    contextMenuTargetBlank,
  }
}
