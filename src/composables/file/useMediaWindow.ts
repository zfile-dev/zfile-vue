import { computed, nextTick, ref, watch, type Ref } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'

/** 固定行高的媒体队列。滚动距离按完整队列计算，键盘和点击始终使用队列下标。 */
export function useMediaWindow<T>(
  viewport: Ref<HTMLElement | null>,
  items: () => T[],
  active: () => number,
  horizontal: () => boolean,
  estimate: number
) {
  const offset = ref(0)
  const extent = ref(0)
  const stride = ref(estimate)
  const gap = ref(0)
  const start = computed(() =>
    Math.max(0, Math.min(items().length - 1, Math.floor(offset.value / stride.value)) - 6)
  )
  const end = computed(() =>
    Math.min(items().length, Math.ceil((offset.value + extent.value) / stride.value) + 7)
  )
  const rows = computed(() =>
    items()
      .slice(start.value, end.value)
      .map((item, i) => ({ item, index: start.value + i }))
  )
  function space(count: number) {
    if (!count) return null
    return {
      flexShrink: 0,
      [horizontal() ? 'width' : 'height']: Math.max(0, count * stride.value - gap.value) + 'px',
    }
  }
  const before = computed(() => space(start.value))
  const after = computed(() => space(items().length - end.value))
  function scroll() {
    const el = viewport.value
    if (el) offset.value = horizontal() ? el.scrollLeft : el.scrollTop
  }
  function measure() {
    const el = viewport.value
    if (!el) return
    const button = el.querySelector('button')
    const axis = horizontal()
    extent.value = axis
      ? Math.min(el.clientWidth, window.innerWidth)
      : Math.min(el.clientHeight, window.innerHeight)
    const size = axis ? button?.offsetWidth : button?.offsetHeight
    if (size) {
      gap.value = parseFloat(getComputedStyle(el)[axis ? 'columnGap' : 'rowGap']) || 0
      stride.value = size + gap.value
    }
    scroll()
  }
  function reveal(index: number) {
    const el = viewport.value
    if (!el || index < 0 || index >= items().length) return
    const pos = index * stride.value
    const limit = Math.max(0, extent.value - stride.value)
    const target = horizontal()
      ? pos - limit / 2
      : Math.min(pos, Math.max(pos - limit, offset.value))
    if (horizontal()) el.scrollLeft = Math.max(0, target)
    else el.scrollTop = Math.max(0, target)
    scroll()
  }
  useEventListener(viewport, 'scroll', scroll, { passive: true })
  useResizeObserver(viewport, measure)
  watch(
    [viewport, horizontal, () => items().length],
    async () => {
      measure()
      await nextTick()
      reveal(Math.max(0, active()))
    },
    { flush: 'post', immediate: true }
  )
  watch(active, reveal, { flush: 'post' })

  async function navigate(event: KeyboardEvent) {
    const step = horizontal() ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
    if (!(event.target instanceof HTMLButtonElement)) return
    const index = Number(event.target.dataset.mediaIndex)
    if (!Number.isInteger(index)) return
    const key = event.key
    if (key === 'Enter' || key === ' ') {
      event.stopPropagation()
      return
    }
    if (![...step, 'Home', 'End'].includes(key)) return
    event.preventDefault()
    event.stopPropagation()
    const last = items().length - 1
    const next =
      key === 'Home'
        ? 0
        : key === 'End'
          ? last
          : Math.max(0, Math.min(last, index + (key === step[0] ? -1 : 1)))
    reveal(next)
    await nextTick()
    viewport.value
      ?.querySelector<HTMLButtonElement>('[data-media-index="' + next + '"]')
      ?.focus({ preventScroll: true })
  }
  return { rows, before, after, navigate }
}
