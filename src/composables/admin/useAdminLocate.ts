import { inject, onScopeDispose, ref, shallowRef, type Ref } from 'vue'
import { useEventBus } from '@vueuse/core'
import { getElementPlusFormItem } from '~/utils/element-plus-form'
import { getScrollBehavior } from '~/utils/motion'

const resetLocation = Symbol('admin-locate-reset')

function fieldContainer(element: HTMLElement) {
  if (element.matches('input, textarea, select, [data-storage-field-control]')) {
    return (
      getElementPlusFormItem(element) ??
      element.closest<HTMLElement>('[data-setting-item], [data-admin-search-field]') ??
      element
    )
  }
  return element
}

const LOCATE_TIMEOUT_MS = 3000
const HIGHLIGHT_MS = 3600

function scrollToTarget(container: HTMLElement, target: HTMLElement) {
  const viewport = container.getBoundingClientRect()
  const bounds = target.getBoundingClientRect()
  const top = bounds.top - viewport.top
  // 顶部留出固定分组导航的位置，超长设置行优先露出标题和第一组控件。
  const inset = Math.min(96, viewport.height / 4)
  const offset = Math.max(inset, viewport.height / 3 - bounds.height / 2)
  if (top < inset || bounds.bottom > viewport.bottom - 48) {
    container.scrollBy({ top: top - offset, behavior: getScrollBehavior() })
  }
}

export default function useAdminLocate(
  container = inject<Ref<HTMLElement | null>>('adminScrollContainerRef', ref(null))
) {
  const { on, emit: reset } = useEventBus<void>(resetLocation)
  let frame = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const hint = shallowRef<{ target: HTMLElement; message?: string }>()

  const clear = () => {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    hint.value?.target.removeAttribute('data-admin-located')
    hint.value = undefined
  }

  // 同一页面的搜索、路由和分组导航各有定位实例，新的定位需取消上一个实例的计时器。
  on(clear)
  onScopeDispose(clear)

  const mark = (target: HTMLElement, message?: string, persistent = false) => {
    target.setAttribute('data-admin-located', '')
    hint.value = { target, message }
    if (!persistent)
      timer = setTimeout(() => target.removeAttribute('data-admin-located'), HIGHLIGHT_MS)
  }

  const outline = (element: HTMLElement) => {
    reset()
    mark(fieldContainer(element))
  }

  const locate = (
    resolve: () => HTMLElement | null | undefined,
    options: { message?: string; persistent?: boolean } = {}
  ) => {
    reset()
    const deadline = performance.now() + LOCATE_TIMEOUT_MS
    let previous: HTMLElement | undefined
    let previousTop = 0
    const check = () => {
      const root = container.value
      const element = resolve()
      const target = element && fieldContainer(element)
      if (root && target && root.contains(target) && target.getClientRects().length) {
        const top = target.getBoundingClientRect().top
        // 异步组件和切页动画可能替换节点，等布局稳定后只滚动一次。
        if (previous === target && Math.abs(previousTop - top) < 1) {
          scrollToTarget(root, target)
          mark(target, options.message, options.persistent)
          return
        }
        previous = target
        previousTop = top
      } else {
        previous = undefined
      }
      if (performance.now() < deadline) frame = requestAnimationFrame(check)
    }
    frame = requestAnimationFrame(check)
  }

  return { locate, outline, clear, hint }
}

export function useAdminSettingAnchor(id: string) {
  const route = useRoute()
  const { locate, clear } = useAdminLocate()
  watch(
    () => route.hash,
    (hash) => {
      if (hash === '#' + id) locate(() => document.getElementById(id))
      else clear()
    },
    { immediate: true, flush: 'post' }
  )
}
