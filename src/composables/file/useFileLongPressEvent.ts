import { onLongPress, useEventListener } from '@vueuse/core'
import type { Ref } from 'vue'

import uaBrowser from 'ua-browser'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
import useFileContextMenu from '~/composables/file/useFileContextMenu'

interface BrowserInfo {
  os?: string
  device?: string
}

type FileContainerRef = Ref<HTMLElement | null | undefined>
const browserInfo = uaBrowser() as BrowserInfo
const fileDataStore = useFileDataStore()
const { showFileMenu } = useFileContextMenu()

const findItem = (identityElement: HTMLElement): FileListItem | undefined => {
  const { fileName, fileType, path = '' } = identityElement.dataset
  return fileDataStore.fileList.find(
    (item) => item.name === fileName && item.type === fileType && (item.path || '') === path
  )
}

export default function useFileLongPressEvent(elRef: FileContainerRef) {
  const { contextMenuEnabled } = useFileInteractionConfig()
  const appleTouch =
    browserInfo.os === 'iOS' || (browserInfo.os === 'MacOS' && browserInfo.device === 'Tablet')
  let touchCard: HTMLElement | null = null
  let handled = false
  let cancelled = false

  const getCard = (event: Event) =>
    event.target instanceof Element
      ? event.target.closest<HTMLElement>('[data-file-card-item]')
      : null

  useEventListener(
    elRef,
    'pointerdown',
    (event) => {
      touchCard = event.pointerType === 'touch' ? getCard(event) : null
      handled = false
      cancelled = false
    },
    true
  )
  useEventListener(
    elRef,
    'pointercancel',
    () => {
      cancelled = true
    },
    true
  )

  // 原生菜单事件可能先于或晚于长按计时器，同一次触摸只打开一次菜单。
  useEventListener(
    elRef,
    'contextmenu',
    (event) => {
      const card = getCard(event)
      if (!card || card !== touchCard || !contextMenuEnabled.value) return
      if (handled) {
        event.preventDefault()
        event.stopPropagation()
      } else {
        handled = true
      }
    },
    true
  )
  // 松手时菜单已覆盖触点，浏览器合成的点击可能落在菜单操作上。
  useEventListener(
    elRef,
    'touchend',
    (event) => {
      if (handled && event.cancelable) event.preventDefault()
      touchCard = null
    },
    { capture: true, passive: false }
  )

  onLongPress(
    elRef,
    (event) => {
      const target = event.target
      if (cancelled || !(target instanceof Element) || !elRef.value?.contains(target)) return
      const card = getCard(event)
      if (card) {
        if (card !== touchCard || handled || !contextMenuEnabled.value) return
        if (target.closest('button') && !target.closest('[data-file-card-open]')) return
        const row = findItem(card)
        if (!row || row.type === 'BACK') return
        handled = true
        showFileMenu(row, null, event)
        return
      }
      if (!appleTouch) return
      const rowElement = target.closest('[data-file-list-table] [data-file-item="file"]')
      const identity = rowElement?.querySelector<HTMLElement>('[data-file-name][data-file-type]')
      const row = identity && findItem(identity)
      if (row) showFileMenu(row, null, event)
      else showFileMenu(event)
    },
    { modifiers: { stop: appleTouch, capture: true } }
  )
}
