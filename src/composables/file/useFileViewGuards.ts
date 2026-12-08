import useFileSelect from '~/composables/file/useFileSelect'
import { hasBlockingModalLayer } from '~/composables/useModalLayer'

export const hoverBody = (): boolean => {
  return Boolean(document.querySelector('[data-file-surface]:hover'))
}

export const hasDialog = (): boolean => {
  return hasBlockingModalLayer('file-interaction')
}

export const hasEditableFocus = (): boolean => {
  const activeEl = document.activeElement
  if (!(activeEl instanceof HTMLElement)) {
    return false
  }

  const tagName = activeEl.tagName
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || activeEl.isContentEditable === true
}

export const allowFileViewShortcuts = (): boolean => {
  const { activeView } = useFileSelect()
  if (!activeView.value) {
    return false
  }

  if (!hoverBody() || hasDialog()) {
    return false
  }

  return activeView.value.allowShortcuts?.() !== false
}
