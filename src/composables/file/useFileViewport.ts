import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type Ref,
} from 'vue'
import { useEventListener, useIntersectionObserver, useResizeObserver } from '@vueuse/core'
import type { TableRenderRow } from './grouping/types'
import { isGroupHeaderRow } from './useFileGrouping'

export interface ViewportRange {
  top: number
  bottom: number
}

export const WINDOW_THRESHOLD = 100

// 整行共用同一偏移，最后一个值是列表总高度。两端都保留完整行。
export function windowRange(offsets: number[], range: ViewportRange) {
  const count = offsets.length - 1
  function boundary(value: number) {
    let low = 0
    let high = count
    while (low < high) {
      const mid = (low + high) >>> 1
      if (offsets[mid] < value) low = mid + 1
      else high = mid
    }
    return low
  }
  const start = boundary(offsets[Math.max(0, boundary(range.top) - 1)])
  const end = Math.max(start, boundary(range.bottom))
  return { start, end, before: offsets[start], after: offsets[count] - offsets[end] }
}

export function gridOffsets(
  length: number,
  columns: number,
  stride: number,
  headerHeight: number,
  isHeader: (i: number) => boolean
) {
  let y = 0
  let column = 0
  const offsets: number[] = []
  for (let i = 0; i < length; i++) {
    if (isHeader(i)) {
      if (column) y += stride
      column = 0
      offsets.push(y)
      y += headerHeight
    } else {
      offsets.push(y)
      if (++column === columns) {
        column = 0
        y += stride
      }
    }
  }
  offsets.push(column ? y + stride : y)
  return offsets
}

type View = 'table' | 'card' | 'gallery'
interface ScrollMemory {
  view: View
  source: () => object
}

// 仅同一份列表切换视图时恢复滚动。换目录、排序和刷新都会创建新列表。
const positions = new WeakMap<object, Partial<Record<View, number>>>()

export function useFileViewport(root: Ref<HTMLElement | null>, memory?: ScrollMemory) {
  const range = shallowRef<ViewportRange>({ top: 0, bottom: window.innerHeight * 1.5 })
  const scrollParent = shallowRef<HTMLElement | null>(null)
  function measure() {
    const element = root.value
    if (!element) return
    const origin = element.getBoundingClientRect().top
    let top = 0
    let bottom = window.innerHeight
    let parent: HTMLElement | null = null
    for (let el = element.parentElement; el; el = el.parentElement) {
      if (!['auto', 'scroll', 'overlay'].includes(getComputedStyle(el).overflowY)) continue
      const rect = el.getBoundingClientRect()
      top = Math.max(top, rect.top)
      bottom = Math.min(bottom, rect.bottom)
      if (!parent && el.scrollHeight > el.clientHeight) parent = el
    }
    scrollParent.value = parent
    // 以半屏为步长，避免每个像素滚动都重建列表。
    const step = Math.max(240, Math.ceil((bottom - top) / 2))
    const start = Math.max(0, Math.floor((top - origin) / step) * step)
    const next = { top: start - step, bottom: start + 4 * step }
    if (range.value.top !== next.top || range.value.bottom !== next.bottom) range.value = next
  }
  useEventListener(
    window,
    'scroll',
    (event) => {
      if (
        event.target === document ||
        (event.target instanceof Element && root.value && event.target.contains(root.value))
      )
        measure()
    },
    { capture: true, passive: true }
  )
  useEventListener(window, 'resize', measure, { passive: true })
  useResizeObserver(root, measure)
  useIntersectionObserver(root, measure)
  useResizeObserver(scrollParent, measure)
  watch(root, measure, { flush: 'post' })
  let restoreFrame = 0
  if (memory) {
    onMounted(() => {
      const source = memory.source()
      const saved = positions.get(source)?.[memory.view]
      if (!saved) return
      const restore = () => {
        if (source !== memory.source() || !root.value) return
        // 切换视图的退场期间，旧列表会暂时撑开页面，实际滚动容器尚未确定。
        if (root.value.closest('[data-file-surface]')?.querySelector('[data-file-view-leaving]')) {
          restoreFrame = requestAnimationFrame(restore)
          return
        }
        measure()
        if (scrollParent.value) {
          scrollParent.value.scrollTop = saved
          measure()
        }
      }
      restoreFrame = requestAnimationFrame(restore)
    })
    onBeforeUnmount(() => {
      cancelAnimationFrame(restoreFrame)
      const source = memory.source()
      const saved = positions.get(source) || {}
      saved[memory.view] = scrollParent.value?.scrollTop || 0
      positions.set(source, saved)
    })
  }
  function reveal(y: number) {
    cancelAnimationFrame(restoreFrame)
    measure()
    const el = root.value
    if (!el) return
    const parent = scrollParent.value
    const position = el.getBoundingClientRect().top + y
    if (parent)
      parent.scrollTop += position - parent.getBoundingClientRect().top - parent.clientHeight / 2
    else window.scrollBy(0, position - window.innerHeight / 2)
    measure()
  }
  return { range, measure, reveal }
}

export function useFileGrid<T extends TableRenderRow>(
  root: Ref<HTMLElement | null>,
  items: () => T[],
  initialHeight: number,
  mode: 'table' | 'card' | 'shelf',
  source?: () => object
) {
  const grid = mode !== 'table'
  const viewport = useFileViewport(
    root,
    source && mode !== 'shelf' ? { view: mode, source } : undefined
  )
  const rows = computed(items)
  const height = ref(initialHeight)
  const header = ref(mode === 'table' ? 54 : 36)
  const columns = ref(1)
  const gap = ref(0)
  const layout = computed(() => {
    const list = rows.value
    if (list.length <= WINDOW_THRESHOLD) return null
    return gridOffsets(
      list.length,
      columns.value,
      height.value + gap.value,
      header.value + gap.value,
      (i) =>
        isGroupHeaderRow(list[i]) ||
        (mode === 'shelf' &&
          columns.value === 2 &&
          i === 0 &&
          'type' in list[i] &&
          list[i].type === 'BACK')
    )
  })
  const visible = computed(() => {
    const list = rows.value
    const offsets = layout.value
    if (!offsets) return { items: list, start: 0, before: 0, after: 0 }
    const { start, end, before, after } = windowRange(offsets, viewport.range.value)
    return { items: list.slice(start, end), start, before, after }
  })
  function measure() {
    const element = root.value
    if (!element || !layout.value) return
    if (grid) {
      const style = getComputedStyle(element)
      columns.value = Math.max(1, style.gridTemplateColumns.split(' ').length)
      gap.value = parseFloat(style.rowGap) || 0
    }
    const row = element.querySelector<HTMLElement>(
      '[data-file-item="file"]:not([data-file-type="BACK"])'
    )
    const group = element.querySelector<HTMLElement>(
      mode === 'shelf' ? '[data-gallery-navigation]' : '[data-file-item="group"]'
    )
    if (row?.offsetHeight) height.value = row.offsetHeight
    if (group?.offsetHeight) header.value = group.offsetHeight
  }
  useResizeObserver(root, measure)
  watch([root, visible], measure, { flush: 'post' })
  async function reveal(name: string, type: string) {
    await nextTick()
    measure()
    await nextTick()
    const offsets = layout.value
    if (!offsets) return
    const index = rows.value.findIndex(
      (item) => !isGroupHeaderRow(item) && item.name === name && (!type || item.type === type)
    )
    if (index >= 0) viewport.reveal(offsets[index])
  }
  return { visible, reveal }
}
