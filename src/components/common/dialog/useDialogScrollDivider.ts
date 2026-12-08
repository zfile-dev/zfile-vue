import { onBeforeUnmount, ref, watch } from 'vue'
import type { Ref } from 'vue'

const SCROLL_AREA_SELECTOR = '[data-dialog-scroll]'

interface UseDialogScrollDividerOptions {
  visible: () => boolean
  content: Ref<HTMLElement | null | undefined>
}

export function useDialogScrollDivider(options: UseDialogScrollDividerOptions) {
  const scrolled = ref(false)
  const moreBelow = ref(false)

  let body: HTMLElement | null = null
  let resizeObserver: ResizeObserver | null = null
  let mutationObserver: MutationObserver | null = null
  let frame = 0

  const isScrollArea = (target: EventTarget | null): target is HTMLElement =>
    target === body || (target instanceof HTMLElement && target.matches(SCROLL_AREA_SELECTOR))

  const measure = () => {
    frame = 0
    if (!body) return
    const areas = [body, ...Array.from(body.querySelectorAll<HTMLElement>(SCROLL_AREA_SELECTOR))]
    const scrollable = areas.filter((el) => el.scrollHeight - el.clientHeight > 1)
    scrolled.value = scrollable.some((el) => el.scrollTop > 0)
    moreBelow.value = scrollable.some((el) => el.scrollHeight - el.clientHeight - el.scrollTop > 1)
  }

  const schedule = () => {
    if (frame) return
    frame = requestAnimationFrame(measure)
  }

  const handleScroll = (event: Event) => {
    if (isScrollArea(event.target)) schedule()
  }

  const detach = () => {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    body?.removeEventListener('scroll', handleScroll, true)
    body?.removeEventListener('load', schedule, true)
    resizeObserver?.disconnect()
    mutationObserver?.disconnect()
    resizeObserver = null
    mutationObserver = null
    body = null
    scrolled.value = false
    moreBelow.value = false
  }

  const attach = (content: HTMLElement) => {
    const nextBody = content.parentElement
    if (!nextBody || nextBody === body) return
    detach()
    body = nextBody
    body.addEventListener('scroll', handleScroll, { capture: true, passive: true })
    body.addEventListener('load', schedule, true)
    resizeObserver = new ResizeObserver(schedule)
    resizeObserver.observe(body)
    resizeObserver.observe(content)
    mutationObserver = new MutationObserver(schedule)
    mutationObserver.observe(content, { childList: true, subtree: true })
    schedule()
  }

  watch(
    [options.visible, options.content],
    ([visible, content]) => {
      if (visible && content) attach(content)
      else detach()
    },
    { flush: 'post', immediate: true }
  )

  onBeforeUnmount(detach)

  return { scrolled, moreBelow }
}
