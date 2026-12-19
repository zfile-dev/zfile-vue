import { inject, onScopeDispose, ref, shallowRef, type Ref } from 'vue'
import { getScrollBehavior } from '~/utils/motion'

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
  let frame = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const hint = shallowRef<{ target: HTMLElement; message?: string }>()

  const clear = () => {
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    hint.value?.target.removeAttribute('data-admin-located')
    hint.value?.target.removeAttribute('data-admin-control-located')
    hint.value = undefined
  }

  const locate = (
    resolve: () => HTMLElement | null | undefined,
    options: { message?: string; control?: boolean } = {}
  ) => {
    clear()
    const deadline = performance.now() + LOCATE_TIMEOUT_MS
    let previous: HTMLElement | undefined
    let previousTop = 0
    const check = () => {
      const root = container.value
      const target = resolve()
      if (root && target && root.contains(target) && target.getClientRects().length) {
        const top = target.getBoundingClientRect().top
        // 异步组件和切页动画可能替换节点，等布局稳定后只滚动一次。
        if (previous === target && Math.abs(previousTop - top) < 1) {
          scrollToTarget(root, target)
          hint.value = { target, message: options.message }
          if (options.control) {
            target.setAttribute('data-admin-control-located', '')
          } else {
            target.setAttribute('data-admin-located', '')
            timer = setTimeout(() => target.removeAttribute('data-admin-located'), HIGHLIGHT_MS)
          }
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

  onScopeDispose(clear)
  return { locate, clear, hint }
}
