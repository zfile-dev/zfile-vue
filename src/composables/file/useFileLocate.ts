import useFileDataStore from '~/stores/file-data'

/** 每次读取定位参数只消费一次定位尝试，保留 query 以支持刷新和返回后重新定位。 */
const locateName = ref('')
const locateType = ref('')
let flashTimer: ReturnType<typeof setTimeout> | null = null
let flashElement: HTMLElement | null = null
let pending = false
let followFrame: number | null = null
let awaitingTarget = false
let targetObserver: MutationObserver | null = null
let targetWaitTimer: ReturnType<typeof setTimeout> | null = null

const TARGET_WAIT_MS = 3000
const FLASH_DURATION_MS = 2400

let revealTarget: ((name: string, type: string) => void) | null = null

export function setLocateReveal(fn: ((name: string, type: string) => void) | null) {
  revealTarget = fn
  if (fn && awaitingTarget) {
    fn(locateName.value, locateType.value)
  }
}

const stopWaitingForTarget = () => {
  targetObserver?.disconnect()
  targetObserver = null
  if (targetWaitTimer) {
    clearTimeout(targetWaitTimer)
    targetWaitTimer = null
  }
  awaitingTarget = false
}

const clearFlash = () => {
  flashElement?.classList.remove('zf-file-locate--flash')
  flashElement = null
  if (flashTimer) {
    clearTimeout(flashTimer)
    flashTimer = null
  }
  if (followFrame !== null) {
    cancelAnimationFrame(followFrame)
    followFrame = null
  }
}

const getLayoutTop = (el: HTMLElement) => {
  let top = 0
  let node: HTMLElement | null = el
  while (node) {
    top += node.offsetTop
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null
  }
  return top
}

const isScrollableY = (el: HTMLElement) => {
  const style = window.getComputedStyle(el)
  const overflowY = style.overflowY
  return (
    el.scrollHeight > el.clientHeight + 1 &&
    (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay')
  )
}

const getScrollableAncestors = (el: HTMLElement) => {
  const containers: HTMLElement[] = []
  let current = el.parentElement

  while (current && current !== document.body && current !== document.documentElement) {
    if (isScrollableY(current)) {
      containers.push(current)
    }
    current = current.parentElement
  }

  return containers
}

const isFullyVisibleInContainer = (target: HTMLElement, container: HTMLElement) => {
  const targetRect = target.getBoundingClientRect()
  const containerRect = container.getBoundingClientRect()
  return targetRect.top >= containerRect.top && targetRect.bottom <= containerRect.bottom
}

const scrollTargetIntoContainerCenter = (
  target: HTMLElement,
  container: HTMLElement,
  behavior: ScrollBehavior
) => {
  const targetRect = target.getBoundingClientRect()
  const containerRect = container.getBoundingClientRect()
  const top =
    targetRect.top -
    containerRect.top +
    container.scrollTop -
    Math.max(0, (container.clientHeight - targetRect.height) / 2)

  container.scrollTo({
    top: Math.max(0, top),
    behavior,
  })
}

const scrollElementToCenter = (el: HTMLElement, behavior: ScrollBehavior) => {
  const containers = getScrollableAncestors(el)

  if (containers.length === 0) {
    el.scrollIntoView({
      behavior,
      block: 'center',
    })
    return
  }

  let target = el
  containers.forEach((container) => {
    if (target !== el && isFullyVisibleInContainer(target, container)) {
      target = container
      return
    }

    scrollTargetIntoContainerCenter(target, container, behavior)
    target = container
  })
}

export default function useFileLocate() {
  const route = useRoute()
  const toast = useToast()
  const fileDataStore = useFileDataStore()

  const readLocateFromQuery = () => {
    const name = route.query.locate
    const type = route.query.locateType
    locateName.value = typeof name === 'string' ? name : ''
    locateType.value = typeof type === 'string' ? type : ''
    pending = !!locateName.value
  }

  const isLocateRow = (row?: { name?: string; type?: string } | null) => {
    if (!locateName.value || !row || row.type === 'BACK') {
      return false
    }
    if (row.name !== locateName.value) {
      return false
    }
    return !locateType.value || row.type === locateType.value
  }

  const findTargetEl = (): HTMLElement | null => {
    const marked = Array.from(
      document.querySelectorAll<HTMLElement>('[data-file-locate-target]')
    ).find((el) => !el.closest('[data-file-view-leaving]'))
    if (!marked) {
      return null
    }

    return marked.closest<HTMLElement>('[data-file-item="file"]') || marked
  }

  const followFlashTarget = (lastTop: number) => {
    followFrame = requestAnimationFrame(() => {
      const el = flashElement?.isConnected ? flashElement : findTargetEl()
      if (!el) {
        followFlashTarget(lastTop)
        return
      }
      if (el !== flashElement) {
        flashElement?.classList.remove('zf-file-locate--flash')
        flashElement = el
        el.classList.add('zf-file-locate--flash')
      }
      const top = getLayoutTop(el)
      if (top !== lastTop) {
        scrollElementToCenter(el, 'auto')
      }
      followFlashTarget(top)
    })
  }

  const flashTarget = (el: HTMLElement) => {
    stopWaitingForTarget()
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scrollElementToCenter(el, prefersReduced ? 'auto' : 'smooth')
    flashElement = el
    el.classList.add('zf-file-locate--flash')
    flashTimer = setTimeout(clearFlash, FLASH_DURATION_MS)
    followFlashTarget(getLayoutTop(el))
  }

  const flashWhenRendered = () => {
    stopWaitingForTarget()
    clearFlash()
    const el = findTargetEl()
    if (el) {
      flashTarget(el)
      return
    }
    awaitingTarget = true
    targetObserver = new MutationObserver(() => {
      const target = findTargetEl()
      if (target) {
        flashTarget(target)
      }
    })
    targetObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-file-locate-target'],
    })
    targetWaitTimer = setTimeout(stopWaitingForTarget, TARGET_WAIT_MS)
  }

  const tryLocate = async () => {
    if (!locateName.value) {
      return
    }
    if (!pending) {
      return
    }
    const source = fileDataStore.fileListSource
    const index = source.findIndex((item) => isLocateRow(item))
    if (index === -1) {
      pending = false
      toast.warning('未定位到该文件，源文件可能已被移动或删除')
      return
    }
    pending = false

    // 目标下标可能超出当前渲染窗口，扩窗后才会渲染出行
    const needSize = index + 1
    if (fileDataStore.loadFileSize !== -1 && fileDataStore.loadFileSize < needSize) {
      if (!(await fileDataStore.updateLoadFileSize(needSize))) return
    }

    // 分组折叠时目标行不在 DOM，先请当前视图展开目标所在分组
    if (revealTarget) {
      revealTarget(locateName.value, locateType.value)
    }

    await nextTick()
    flashWhenRendered()
  }

  return { locateName, locateType, isLocateRow, readLocateFromQuery, tryLocate }
}
