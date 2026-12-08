import type { MaybeRefOrGetter, Ref } from 'vue'
import { imageRequestQueue } from '~/utils/image-request-queue'

const MAX_ATTEMPTS = 2
const RETRY_DELAY_MS = 5000
const VISIBLE_ROOT_MARGIN = '200px'
const GENERATING_DELAY_MS = 300

const loadedSources = new Set<string>()
const failedSources = new Set<string>()

const visibilityHandlers = new WeakMap<Element, (_visible: boolean) => void>()
let sharedObserver: IntersectionObserver | null = null

const byScreenPosition = (a: IntersectionObserverEntry, b: IntersectionObserverEntry) =>
  a.boundingClientRect.top - b.boundingClientRect.top ||
  a.boundingClientRect.left - b.boundingClientRect.left

const getObserver = () => {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        ;[...entries].sort(byScreenPosition).forEach((entry) => {
          visibilityHandlers.get(entry.target)?.(entry.isIntersecting)
        })
      },
      { rootMargin: VISIBLE_ROOT_MARGIN }
    )
  }
  return sharedObserver
}

export default function useThumbnailLoader(
  target: Ref<HTMLElement | null>,
  image: Ref<HTMLImageElement | null>,
  source: MaybeRefOrGetter<string | null | undefined>
) {
  const displaySrc = ref<string | null>(null)

  const applySrc = (src: string | null) => {
    displaySrc.value = src
    const element = image.value
    if (!element) return
    if (!src) {
      element.removeAttribute('src')
    } else if (element.getAttribute('src') !== src) {
      element.src = src
    }
  }
  const loaded = ref(false)
  const failed = ref(false)
  const generating = ref(false)

  let visible = false
  let attempts = 0
  let cancelRequest: (() => void) | null = null
  let finishRequest: (() => void) | null = null
  let retryTimer: number | undefined
  let observedElement: HTMLElement | null = null
  let generatingTimer: number | undefined

  const setBusy = (busy: boolean) => {
    if (!busy) {
      window.clearTimeout(generatingTimer)
      generatingTimer = undefined
      generating.value = false
      return
    }
    if (generatingTimer !== undefined || generating.value) {
      return
    }
    generatingTimer = window.setTimeout(() => {
      generatingTimer = undefined
      generating.value = true
    }, GENERATING_DELAY_MS)
  }

  const cancelPendingRequest = () => {
    const cancel = cancelRequest
    cancelRequest = null
    finishRequest = null
    cancel?.()
    if (retryTimer === undefined) {
      setBusy(false)
    }
  }

  const settleRequest = () => {
    const finish = finishRequest
    cancelRequest = null
    finishRequest = null
    finish?.()
  }

  const clearRetry = () => {
    if (retryTimer !== undefined) {
      window.clearTimeout(retryTimer)
      retryTimer = undefined
    }
  }

  const requestLoad = () => {
    const src = toValue(source)
    if (
      !src ||
      !visible ||
      failed.value ||
      loaded.value ||
      displaySrc.value ||
      cancelRequest ||
      retryTimer !== undefined
    ) {
      return
    }
    cancelRequest = imageRequestQueue.enqueue({
      priority: 'visible',
      canStart: () => visible,
      onSkip: () => {
        cancelRequest = null
        setBusy(false)
      },
      start: (finish) => {
        finishRequest = finish
        applySrc(src)
        return () => {
          applySrc(null)
        }
      },
    })
    setBusy(true)
  }

  const reset = () => {
    cancelPendingRequest()
    clearRetry()
    attempts = 0
    loaded.value = false
    const src = toValue(source)
    failed.value = !!src && failedSources.has(src)
    applySrc(src && !failed.value && loadedSources.has(src) ? src : null)
    setBusy(!!displaySrc.value)
    requestLoad()
  }

  const handleVisibility = (isVisible: boolean) => {
    visible = isVisible
    if (isVisible) {
      requestLoad()
    }
  }

  const stopObserving = () => {
    if (observedElement) {
      sharedObserver?.unobserve(observedElement)
      visibilityHandlers.delete(observedElement)
      observedElement = null
    }
  }

  const handleLoad = () => {
    const src = displaySrc.value
    settleRequest()
    if (src) {
      loadedSources.add(src)
    }
    loaded.value = true
    setBusy(false)
  }

  const handleError = () => {
    const src = displaySrc.value
    settleRequest()
    applySrc(null)
    if (!src) {
      setBusy(false)
      return
    }
    loadedSources.delete(src)
    attempts++
    if (attempts >= MAX_ATTEMPTS) {
      failedSources.add(src)
      failed.value = true
      setBusy(false)
      return
    }
    retryTimer = window.setTimeout(() => {
      retryTimer = undefined
      requestLoad()
    }, RETRY_DELAY_MS)
  }

  watch(
    target,
    (element) => {
      if (element === observedElement) {
        return
      }
      stopObserving()
      visible = false
      if (element) {
        observedElement = element
        visibilityHandlers.set(element, handleVisibility)
        getObserver().observe(element)
      }
    },
    { immediate: true, flush: 'post' }
  )

  watch(image, () => applySrc(displaySrc.value), { flush: 'post' })

  watch(() => toValue(source), reset, { immediate: true })

  onBeforeUnmount(() => {
    stopObserving()
    cancelPendingRequest()
    clearRetry()
    setBusy(false)
  })

  return { displaySrc, loaded, failed, generating, handleLoad, handleError }
}
