import { computed, onScopeDispose, ref, watch, type CSSProperties, type Ref } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { ACTION_BAR_BUTTON_WIDTH_PC } from '~/utils/action-bar-layout'

export default function useMenuCustomizeResize(
  frame: Ref<HTMLElement | undefined>,
  enabled: Readonly<Ref<boolean>>
) {
  const previewWidth = ref<number>()
  const maximumWidth = ref(0)
  const minimumWidth = computed(() =>
    Math.min(ACTION_BAR_BUTTON_WIDTH_PC * 3 + 16 * 2 + 32 + 2, maximumWidth.value)
  )
  const currentWidth = computed(() =>
    previewWidth.value === undefined ? maximumWidth.value : previewWidth.value
  )
  const surfaceStyle = computed<CSSProperties>(() =>
    enabled.value && previewWidth.value !== undefined ? { width: `${previewWidth.value}px` } : {}
  )
  const isResizing = ref(false)
  let origin:
    | {
        pointerId: number
        target: HTMLElement
        pointerX: number
        width: number
        originalWidth: number | undefined
      }
    | undefined

  const clampWidth = (value: number) =>
    Math.min(maximumWidth.value, Math.max(minimumWidth.value, value))
  const finishResize = () => {
    const active = origin
    origin = undefined
    isResizing.value = false
    if (active?.target.hasPointerCapture(active.pointerId)) {
      active.target.releasePointerCapture(active.pointerId)
    }
  }
  const cancelResize = () => {
    const active = origin
    finishResize()
    if (active) previewWidth.value = active.originalWidth
  }
  const resetWidth = () => {
    finishResize()
    previewWidth.value = undefined
  }
  const startResize = (event: PointerEvent) => {
    if (!enabled.value || event.button !== 0 || maximumWidth.value <= minimumWidth.value) return
    const target = event.currentTarget as HTMLElement
    origin = {
      pointerId: event.pointerId,
      target,
      pointerX: event.clientX,
      width: currentWidth.value,
      originalWidth: previewWidth.value,
    }
    isResizing.value = true
    target.setPointerCapture(event.pointerId)
    event.preventDefault()
    event.stopPropagation()
  }
  const resize = (event: PointerEvent) => {
    if (!origin || origin.pointerId !== event.pointerId) return
    previewWidth.value = clampWidth(origin.width + event.clientX - origin.pointerX)
  }
  const onResizeKeydown = (event: KeyboardEvent) => {
    let nextWidth: number
    if (event.key === 'ArrowLeft') nextWidth = currentWidth.value - 16
    else if (event.key === 'ArrowRight') nextWidth = currentWidth.value + 16
    else if (event.key === 'Home') nextWidth = minimumWidth.value
    else if (event.key === 'End') nextWidth = maximumWidth.value
    else return
    event.preventDefault()
    previewWidth.value = clampWidth(nextWidth)
  }

  useResizeObserver(frame, ([entry]) => {
    maximumWidth.value = entry.contentRect.width
  })
  watch(maximumWidth, () => {
    if (previewWidth.value !== undefined) previewWidth.value = clampWidth(previewWidth.value)
  })
  watch(enabled, (value) => {
    if (!value) resetWidth()
  })
  onScopeDispose(finishResize)

  return {
    previewWidth,
    currentWidth,
    minimumWidth,
    maximumWidth,
    surfaceStyle,
    isResizing,
    startResize,
    resize,
    finishResize,
    cancelResize,
    resetWidth,
    onResizeKeydown,
  }
}
