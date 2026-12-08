import { onLongPress } from '@vueuse/core'
import type { Ref } from 'vue'

import uaBrowser from 'ua-browser'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import useFileContextMenu from '~/composables/file/useFileContextMenu'

interface BrowserInfo {
  os?: string
  device?: string
}

type TableContainerRef = Ref<HTMLElement | null | undefined>
type ParseRowFunc = (e: PointerEvent, elementRef: TableContainerRef) => FileListItem | null

const browserInfo = uaBrowser() as BrowserInfo
const fileDataStore = useFileDataStore()
const { showFileMenu } = useFileContextMenu()

const bindElementLongPressEvent = (elementRef: TableContainerRef, parseRowFunc: ParseRowFunc) => {
  function onLongPressCallbackHook(e: PointerEvent) {
    const row = parseRowFunc(e, elementRef)
    if (row) {
      showFileMenu(row, null, e)
    } else {
      showFileMenu(e)
    }
  }

  // 用 VueUse 处理长按时保留原生点击与滚动，系统长按菜单由视图样式抑制。
  onLongPress(elementRef, onLongPressCallbackHook, {
    modifiers: {
      stop: true,
      capture: true,
    },
  })
}

const parseElTableRowFunc = (
  e: PointerEvent,
  elementRef: TableContainerRef
): FileListItem | null => {
  const target = e.target
  if (!(target instanceof Element)) {
    return null
  }
  const listTable = target.closest('[data-file-list-table]')
  if (!listTable || !elementRef.value?.contains(listTable)) {
    return null
  }

  const rowElement = target.closest('[data-file-item="file"]')
  const identityElement = rowElement?.querySelector<HTMLElement>('[data-file-name][data-file-type]')
  if (!identityElement) {
    return null
  }

  const { fileName, fileType, path = '' } = identityElement.dataset

  return (
    fileDataStore.fileList.find((item) => {
      return item.name === fileName && item.type === fileType && (item.path || '') === path
    }) || null
  )
}

export default function useFileLongPressEvent(elRef: TableContainerRef) {
  onMounted(() => {
    const isIOS = browserInfo.os === 'iOS'
    const isIPAD = browserInfo.os === 'MacOS' && browserInfo.device === 'Tablet'
    if (isIOS || isIPAD) {
      bindElementLongPressEvent(elRef, parseElTableRowFunc)
    }
  })
}
