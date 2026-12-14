import { computed, unref, watch, type MaybeRef, type Ref } from 'vue'
import { hasBlockingModalLayer } from '~/composables/useModalLayer'

interface DragPoint {
  x: number
  y: number
}

interface DragRect {
  left: number
  right: number
  top: number
  bottom: number
}

interface DragSelectOptions<T> {
  surfaceRef?: MaybeRef<HTMLElement | null>
  selectableItems?: MaybeRef<T[]>
  selectedItems?: Ref<T[]>
  onSelectionChange?: (selection: T[]) => void
  onDragComplete?: (dragged: boolean) => void
  dragThreshold?: number
  itemSelector?: string
}

/** 选择框使用 fixed 定位，与命中检测统一使用视口坐标。 */
export default function useDragSelect<T>(options: DragSelectOptions<T> = {}) {
  const {
    surfaceRef,
    selectableItems,
    selectedItems,
    onSelectionChange,
    onDragComplete,
    dragThreshold = 5,
    itemSelector = '[data-file-card-item]',
  } = options

  const isDragging = ref(false)
  const isDragActive = ref(false)
  const clickedOnBlank = ref(false)
  const dragStart = ref<DragPoint>({ x: 0, y: 0 })
  const dragEnd = ref<DragPoint>({ x: 0, y: 0 })
  const itemRefs = new Map<T, HTMLElement>()
  // 瀑布流按列挂载，命中结果仍需按源列表顺序排列，保留 Shift 连选的锚点。
  const selectableOrder = computed(() => {
    const order = new Map<T, number>()
    unref(selectableItems)?.forEach((item, index) => order.set(item, index))
    return order
  })
  const preSelectItems = ref<T[]>([])

  const setItemRef = (el: Element | null, item: T) => {
    if (el instanceof HTMLElement) {
      itemRefs.set(item, el)
    } else {
      itemRefs.delete(item)
    }
  }

  const selectionBoxStyle = computed(() => {
    const left = Math.min(dragStart.value.x, dragEnd.value.x)
    const top = Math.min(dragStart.value.y, dragEnd.value.y)
    const width = Math.abs(dragEnd.value.x - dragStart.value.x)
    const height = Math.abs(dragEnd.value.y - dragStart.value.y)

    return {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    }
  })

  const isRectIntersect = (rect1: DragRect, rect2: DOMRect): boolean => {
    return !(
      rect1.right < rect2.left ||
      rect1.left > rect2.right ||
      rect1.bottom < rect2.top ||
      rect1.top > rect2.bottom
    )
  }

  const getSelectionRect = (): DragRect => {
    return {
      left: Math.min(dragStart.value.x, dragEnd.value.x),
      right: Math.max(dragStart.value.x, dragEnd.value.x),
      top: Math.min(dragStart.value.y, dragEnd.value.y),
      bottom: Math.max(dragStart.value.y, dragEnd.value.y),
    }
  }

  const updateSelection = (isAltPressed: boolean) => {
    const selectionRect = getSelectionRect()

    const intersectedItems: T[] = []
    const order = selectableOrder.value
    for (const [item, el] of itemRefs) {
      if (order.has(item) && isRectIntersect(selectionRect, el.getBoundingClientRect())) {
        intersectedItems.push(item)
      }
    }
    intersectedItems.sort((a, b) => order.get(a)! - order.get(b)!)

    let newSelection: T[]
    if (isAltPressed) {
      const combined = new Set<T>(preSelectItems.value as T[])
      for (const item of intersectedItems) combined.add(item)
      newSelection = [...combined]
    } else {
      newSelection = intersectedItems
    }

    if (selectedItems) {
      selectedItems.value = newSelection
    }
    onSelectionChange?.(newSelection)
  }

  const onDragStart = (e: MouseEvent) => {
    if (e.button !== 0) return

    if (hasBlockingModalLayer('file-interaction')) {
      return
    }

    const eventTarget = e.target
    if (
      eventTarget instanceof Element &&
      !eventTarget.closest(itemSelector) &&
      eventTarget.closest(
        'button, a, input, textarea, select, [role="button"], [contenteditable="true"], [data-file-list-summary]'
      )
    )
      return
    isDragging.value = true
    isDragActive.value = false
    clickedOnBlank.value =
      eventTarget instanceof Element ? !eventTarget.closest(itemSelector) : true

    // 空白区域起拽时抑制原生文本选择；命中文件项则放行其点击/双击语义
    if (clickedOnBlank.value) {
      e.preventDefault()
    }

    dragStart.value = { x: e.clientX, y: e.clientY }
    dragEnd.value = { x: e.clientX, y: e.clientY }

    if (e.altKey) {
      preSelectItems.value = [...(selectedItems?.value || [])]
    } else {
      preSelectItems.value = []
    }

    // 拖拽期间在 window 上跟踪移动/抬起，指针移出起始元素也不中断
    window.addEventListener('mousemove', onDragMove)
    window.addEventListener('mouseup', onDragEnd)
  }

  const onDragMove = (e: MouseEvent) => {
    if (!isDragging.value) return

    dragEnd.value = { x: e.clientX, y: e.clientY }

    if (!isDragActive.value) {
      const distance = Math.sqrt(
        Math.pow(e.clientX - dragStart.value.x, 2) + Math.pow(e.clientY - dragStart.value.y, 2)
      )
      if (distance >= dragThreshold) {
        isDragActive.value = true
        if (!e.altKey) {
          preSelectItems.value = []
          if (selectedItems) {
            selectedItems.value = []
          }
          onSelectionChange?.([])
        }
      }
    }

    if (isDragActive.value) {
      updateSelection(e.altKey)
    }
  }

  const onDragEnd = () => {
    if (!isDragging.value) return

    const dragged = isDragActive.value
    window.removeEventListener('mousemove', onDragMove)
    window.removeEventListener('mouseup', onDragEnd)

    if (!isDragActive.value && clickedOnBlank.value) {
      if (selectedItems) {
        selectedItems.value = []
      }
      onSelectionChange?.([])
    }

    onDragComplete?.(dragged)
    isDragging.value = false
    isDragActive.value = false
    preSelectItems.value = []
  }

  let boundSurface: HTMLElement | null = null
  const bindSurface = (el: HTMLElement | null) => {
    if (boundSurface === el) return
    boundSurface?.removeEventListener('mousedown', onDragStart)
    boundSurface = el
    boundSurface?.addEventListener('mousedown', onDragStart)
  }

  watch(
    () => unref(surfaceRef) ?? null,
    (el) => bindSurface(el),
    { immediate: true }
  )

  const cleanup = () => {
    bindSurface(null)
    window.removeEventListener('mousemove', onDragMove)
    window.removeEventListener('mouseup', onDragEnd)
    itemRefs.clear()
  }

  onUnmounted(cleanup)

  return {
    isDragging: isDragActive,
    selectionBoxStyle,
    setItemRef,
    cleanup,
  }
}
