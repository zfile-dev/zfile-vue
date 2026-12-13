import { getScrollBehavior } from '~/utils/motion'

export const isAtScrollEnd = (element: HTMLElement) =>
  element.scrollHeight - element.clientHeight - element.scrollTop <= 1

type LoadTarget = { viewport: HTMLElement | null } | { footer: HTMLElement | null }

function scrollContainers(source: LoadTarget) {
  if ('viewport' in source) return source.viewport ? [source.viewport] : []
  const containers: HTMLElement[] = []
  for (let parent = source.footer?.parentElement; parent; parent = parent.parentElement) {
    if (['auto', 'scroll', 'overlay'].includes(getComputedStyle(parent).overflowY)) {
      containers.push(parent)
    }
  }
  return containers
}

export default function useAutoLoadMore(
  enabled: () => boolean,
  target: () => LoadTarget,
  loadMore: () => void
) {
  watchPostEffect((onCleanup) => {
    if (!enabled()) return
    const source = target()
    const controller = new AbortController()
    onCleanup(() => controller.abort())

    for (const element of scrollContainers(source)) {
      let previous = element.scrollTop
      element.addEventListener(
        'scroll',
        () => {
          const down = element.scrollTop > previous
          previous = element.scrollTop
          if (!down || !enabled()) return
          if ('viewport' in source) {
            if (isAtScrollEnd(element)) loadMore()
            return
          }
          // 列表可能跟随外层页面滚动，底部 README 不计入文件区高度。
          const end = source.footer?.getBoundingClientRect()
          if (!end?.height) return
          const bounds = element.getBoundingClientRect()
          if (end.bottom > bounds.top && end.bottom <= bounds.bottom + 1) loadMore()
        },
        { passive: true, signal: controller.signal }
      )
    }
  })

  function scrollToTop() {
    for (const element of scrollContainers(target())) {
      if (element.scrollTop > 0) element.scrollTo({ top: 0, behavior: getScrollBehavior() })
    }
  }

  return { scrollToTop }
}
