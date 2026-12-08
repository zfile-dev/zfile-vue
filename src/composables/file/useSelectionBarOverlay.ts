import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import type { Ref } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import useUiLayoutStore from '~/stores/ui-layout'

export default function useSelectionBarOverlay(
  wrapperRef: Ref<HTMLElement | null>,
  visibleRef: Readonly<Ref<boolean>>
) {
  const uiLayout = useUiLayoutStore()

  const fileListNeedsSpace = (overlayHeight: number) => {
    const contentEnd = document.querySelector<HTMLElement>(
      '[data-file-surface] [data-file-view]:not([data-file-view-leaving]) [data-file-list-end]'
    )
    if (!contentEnd) return false

    const contentRect = contentEnd.getBoundingClientRect()
    let contentBottom =
      contentEnd.dataset.fileListEnd === 'top' ? contentRect.top : contentRect.bottom
    for (let ancestor = contentEnd.parentElement; ancestor; ancestor = ancestor.parentElement) {
      contentBottom += ancestor.scrollTop
    }
    return contentBottom > window.innerHeight - overlayHeight
  }

  // 入场动画带 translateY 不能用 getBoundingClientRect，改用计算后的 bottom + 面板高度算避让。
  const measureBarOverlay = () => {
    const wrapper = wrapperRef.value
    if (!wrapper || !visibleRef.value) {
      uiLayout.resetSelectionBarOverlay()
      return
    }
    const panel = wrapper.firstElementChild as HTMLElement | null
    const panelHeight = panel ? panel.offsetHeight : 0
    const bottomGap = parseFloat(window.getComputedStyle(wrapper).bottom) || 0
    const overlayHeight = panelHeight + bottomGap
    uiLayout.setSelectionBarOverlayHeight(overlayHeight, fileListNeedsSpace(overlayHeight))
  }

  useResizeObserver(wrapperRef, measureBarOverlay)
  useEventListener(window, 'resize', measureBarOverlay)

  let fileListObserver: MutationObserver | null = null
  onMounted(() => {
    const fileBody = document.querySelector('[data-file-surface]')
    if (!fileBody) return
    fileListObserver = new MutationObserver(measureBarOverlay)
    fileListObserver.observe(fileBody, { childList: true, subtree: true })
  })

  watch(
    () => uiLayout.audioDockHeight,
    () => nextTick(measureBarOverlay)
  )

  watch(
    visibleRef,
    (visible) => {
      if (!visible) {
        uiLayout.resetSelectionBarOverlay()
        return
      }
      nextTick(measureBarOverlay)
    },
    { immediate: true }
  )

  onBeforeUnmount(() => {
    fileListObserver?.disconnect()
    uiLayout.resetSelectionBarOverlay()
  })
}
