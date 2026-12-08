import { useEventListener } from '@vueuse/core'
import { onBeforeUnmount, ref, watch, nextTick, type Ref } from 'vue'

interface UsePdfTouchGesturesOptions {
  scrollContainerRef: Ref<HTMLElement | null>
  enabled: Ref<boolean>
  zoomPercent: Ref<number>
  setZoomPercent: (_value: number) => void
}

interface TouchPoint {
  clientX: number
  clientY: number
}

interface PanGesture {
  type: 'pan'
  point: TouchPoint
  scrollLeft: number
  scrollTop: number
}

interface PinchGesture {
  type: 'pinch'
  distance: number
  zoom: number
  page: HTMLElement
  anchorX: number
  anchorY: number
}

export default function usePdfTouchGestures({
  scrollContainerRef,
  enabled,
  zoomPercent,
  setZoomPercent,
}: UsePdfTouchGesturesOptions) {
  const isTouchActive = ref(false)
  const isPinching = ref(false)
  const pointers = new Map<number, TouchPoint>()
  let gesture: PanGesture | PinchGesture | null = null

  const rebaseGesture = () => {
    gesture = null
    isTouchActive.value = pointers.size > 0
    isPinching.value = pointers.size >= 2
    const scrollElement = scrollContainerRef.value
    const [first, second] = pointers.values()
    if (!scrollElement || !first) return

    if (!second) {
      gesture = {
        type: 'pan',
        point: first,
        scrollLeft: scrollElement.scrollLeft,
        scrollTop: scrollElement.scrollTop,
      }
      return
    }

    const distance = Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY)
    if (distance === 0) return
    const centerX = (first.clientX + second.clientX) / 2
    const centerY = (first.clientY + second.clientY) / 2
    let nearestPage: HTMLElement | null = null
    let nearestDistance = Infinity
    for (const page of Array.from(
      scrollElement.querySelectorAll<HTMLElement>('[data-page-wrapper]')
    )) {
      const rect = page.getBoundingClientRect()
      const pageDistance = Math.max(rect.top - centerY, centerY - rect.bottom, 0)
      if (pageDistance < nearestDistance) {
        nearestPage = page
        nearestDistance = pageDistance
      }
      if (pageDistance === 0) break
    }
    if (!nearestPage) return
    const rect = nearestPage.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return

    // 锚定具体页面，避免多页文档中固定页间距导致缩放位置漂移。
    gesture = {
      type: 'pinch',
      distance,
      zoom: zoomPercent.value,
      page: nearestPage,
      anchorX: (centerX - rect.left) / rect.width,
      anchorY: (centerY - rect.top) / rect.height,
    }
  }

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== 'touch' || !enabled.value) return
    const scrollElement = scrollContainerRef.value
    if (!scrollElement) return
    if (
      event.target instanceof Element &&
      event.target.closest('input, textarea, button, select, a, [contenteditable="true"]')
    ) {
      return
    }
    pointers.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY })
    scrollElement.setPointerCapture(event.pointerId)
    rebaseGesture()
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return
    pointers.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY })
    const scrollElement = scrollContainerRef.value
    if (!scrollElement) return
    if (!gesture) {
      rebaseGesture()
      return
    }
    const [first, second] = pointers.values()
    if (!first) return

    if (gesture.type === 'pan') {
      scrollElement.scrollLeft = gesture.scrollLeft - (first.clientX - gesture.point.clientX)
      scrollElement.scrollTop = gesture.scrollTop - (first.clientY - gesture.point.clientY)
      return
    }
    if (!second) return
    const pinch = gesture
    const distance = Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY)
    const centerX = (first.clientX + second.clientX) / 2
    const centerY = (first.clientY + second.clientY) / 2
    setZoomPercent(Math.round((pinch.zoom * distance) / pinch.distance))

    void nextTick(() => {
      if (gesture !== pinch || !pinch.page.isConnected) return
      const rect = pinch.page.getBoundingClientRect()
      scrollElement.scrollLeft += rect.left + pinch.anchorX * rect.width - centerX
      scrollElement.scrollTop += rect.top + pinch.anchorY * rect.height - centerY
    })
  }

  const releasePointer = (pointerId: number) => {
    const scrollElement = scrollContainerRef.value
    if (scrollElement?.hasPointerCapture(pointerId)) {
      scrollElement.releasePointerCapture(pointerId)
    }
  }

  const onPointerEnd = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return
    releasePointer(event.pointerId)
    rebaseGesture()
  }

  const resetGesture = () => {
    const pointerIds = [...pointers.keys()]
    pointers.clear()
    gesture = null
    isTouchActive.value = false
    isPinching.value = false
    pointerIds.forEach(releasePointer)
  }

  useEventListener(scrollContainerRef, 'pointerdown', onPointerDown)
  useEventListener(scrollContainerRef, 'pointermove', onPointerMove)
  useEventListener(
    scrollContainerRef,
    ['pointerup', 'pointercancel', 'lostpointercapture'],
    onPointerEnd
  )
  useEventListener(window, 'blur', resetGesture)
  useEventListener(document, 'visibilitychange', () => {
    if (document.hidden) resetGesture()
  })
  watch(enabled, (value) => {
    if (!value) resetGesture()
  })
  onBeforeUnmount(resetGesture)

  return { isTouchActive, isPinching }
}
