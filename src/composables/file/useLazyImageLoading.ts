import { nextTick, onBeforeUnmount, reactive, watch, type ObjectDirective, type Ref } from 'vue'
import type { GalleryLayout } from '~/types/gallery'
import { imageRequestQueue } from '~/utils/image-request-queue'

interface LazyImageRequest {
  key: string
  url: string
  group?: string
  column?: number
}

interface LazyImageLoadingOptions {
  root: Ref<HTMLElement | null>
  margin: { x: number; y: number }
  layout?: Ref<GalleryLayout>
  onRequest?: (_request: LazyImageRequest) => void
}

export default function useLazyImageLoading(options: LazyImageLoadingOptions) {
  const requestedSources = reactive(new Map<string, string>())
  const bindings = new Map<HTMLImageElement, LazyImageRequest>()
  const nearby = new Set<HTMLImageElement>()
  const pending = new Set<HTMLImageElement>()
  const cancelRequests = new Map<HTMLImageElement, () => void>()
  const finishRequests = new Map<HTMLImageElement, () => void>()
  let observer: IntersectionObserver | null = null
  let resizeObserver: ResizeObserver | null = null
  let frame: number | null = null
  let scheduled = false
  let generation = 0
  let disposed = false

  const schedule = () => {
    if (disposed || scheduled) return
    scheduled = true
    const currentGeneration = generation
    void nextTick(() => {
      if (disposed || currentGeneration !== generation) return
      frame = requestAnimationFrame(() => {
        frame = null
        scheduled = false
        loadVisibleImages()
      })
    })
  }

  const getVisibleRect = (image: HTMLImageElement, bounds?: DOMRect) => {
    const root = options.root.value
    if (
      !root ||
      !root.clientWidth ||
      !root.clientHeight ||
      !root.contains(image) ||
      !image.getClientRects().length
    )
      return null
    const rootRect = bounds ?? root.getBoundingClientRect()
    const rect = image.getBoundingClientRect()
    if (
      rect.bottom <= rootRect.top - options.margin.y ||
      rect.top >= rootRect.bottom + options.margin.y ||
      rect.right <= rootRect.left - options.margin.x ||
      rect.left >= rootRect.right + options.margin.x
    )
      return null
    return rect
  }

  const setSource = (image: HTMLImageElement, request: LazyImageRequest) => {
    observer?.unobserve(image)
    nearby.delete(image)
    pending.add(image)
    options.onRequest?.(request)
    requestedSources.set(request.key, request.url)
    const cancel = imageRequestQueue.enqueue({
      priority: 'visible',
      canStart: () => bindings.has(image) && getVisibleRect(image) !== null,
      onSkip: () => {
        pending.delete(image)
        cancelRequests.delete(image)
        requestedSources.delete(request.key)
        if (bindings.has(image)) observer?.observe(image)
        schedule()
      },
      start: (finish) => {
        finishRequests.set(image, finish)
        image.src = request.url
        return () => image.removeAttribute('src')
      },
    })
    cancelRequests.set(image, cancel)
  }

  const loadVisibleImages = () => {
    const root = options.root.value
    if (!root || !root.clientWidth || !root.clientHeight) return
    if (
      options.layout &&
      [...pending].some((image) => root.contains(image) && image.getClientRects().length > 0)
    )
      return

    const bounds = root.getBoundingClientRect()
    const candidates = [...nearby].flatMap((image) => {
      const request = bindings.get(image)
      if (!request || pending.has(image)) return []
      const rect = getVisibleRect(image, bounds)
      if (!rect) return []
      const visible =
        rect.bottom > bounds.top &&
        rect.top < bounds.bottom &&
        rect.right > bounds.left &&
        rect.left < bounds.right
      return [{ image, request, rect, visible }]
    })
    candidates.sort(
      (a, b) =>
        Number(b.visible) - Number(a.visible) ||
        a.rect.top - b.rect.top ||
        a.rect.left - b.rect.left
    )

    const first = candidates[0]
    const columns = new Set<number | undefined>()
    for (const candidate of candidates) {
      if (options.layout) {
        if (candidate.request.group !== first.request.group) continue
        if (options.layout.value === 'masonry') {
          if (columns.has(candidate.request.column)) continue
          columns.add(candidate.request.column)
        } else if (Math.abs(candidate.rect.top - first.rect.top) > 1) {
          continue
        }
      }
      setSource(candidate.image, candidate.request)
    }
  }

  const complete = (event: Event) => {
    const image = event.currentTarget as HTMLImageElement
    if (!bindings.has(image)) return
    pending.delete(image)
    finishRequests.get(image)?.()
    finishRequests.delete(image)
    cancelRequests.delete(image)
    schedule()
  }

  const unregister = (image: HTMLImageElement) => {
    image.removeEventListener('load', complete)
    image.removeEventListener('error', complete)
    cancelRequests.get(image)?.()
    cancelRequests.delete(image)
    finishRequests.delete(image)
    observer?.unobserve(image)
    bindings.delete(image)
    nearby.delete(image)
    pending.delete(image)
  }

  const register = (image: HTMLImageElement, request: LazyImageRequest) => {
    const previous = bindings.get(image)
    bindings.set(image, request)
    if (previous?.key === request.key && previous.url === request.url) {
      schedule()
      return
    }
    if (previous) {
      unregister(image)
      image.removeAttribute('src')
      bindings.set(image, request)
    }
    image.addEventListener('load', complete)
    image.addEventListener('error', complete)
    if (requestedSources.get(request.key) === request.url) {
      setSource(image, request)
    } else {
      observer?.observe(image)
    }
  }

  const vLazyImage: ObjectDirective<HTMLImageElement, LazyImageRequest> = {
    mounted: (image, binding) => register(image, binding.value),
    updated: (image, binding) => register(image, binding.value),
    beforeUnmount: (image) => {
      unregister(image)
      schedule()
    },
  }

  watch(
    options.root,
    (root) => {
      observer?.disconnect()
      resizeObserver?.disconnect()
      nearby.clear()
      if (!root) return
      observer = new IntersectionObserver(
        (entries) => {
          if (disposed || options.root.value !== root) return
          for (const entry of entries) {
            const image = entry.target as HTMLImageElement
            if (
              entry.isIntersecting &&
              bindings.has(image) &&
              !pending.has(image) &&
              !image.hasAttribute('src')
            ) {
              nearby.add(image)
            } else {
              nearby.delete(image)
            }
          }
          schedule()
        },
        { root, rootMargin: `${options.margin.y}px ${options.margin.x}px` }
      )
      resizeObserver = new ResizeObserver(schedule)
      resizeObserver.observe(root)
      for (const image of bindings.keys()) {
        if (!image.hasAttribute('src')) observer.observe(image)
      }
    },
    { immediate: true, flush: 'post' }
  )

  const reset = () => {
    generation++
    if (frame !== null) cancelAnimationFrame(frame)
    frame = null
    scheduled = false
    for (const image of bindings.keys()) unregister(image)
    requestedSources.clear()
  }

  onBeforeUnmount(() => {
    disposed = true
    reset()
    observer?.disconnect()
    resizeObserver?.disconnect()
  })

  return { vLazyImage, requestedSources, reset }
}
