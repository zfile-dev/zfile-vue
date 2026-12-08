const IMAGE_VIEWER_WRAPPER_SELECTOR = '.el-image-viewer__wrapper'
const IMAGE_VIEWER_IMAGE_SELECTOR = '.el-image-viewer__img'

export const isElementPlusImageViewerImage = (target: EventTarget | null): boolean => {
  return target instanceof HTMLImageElement && target.matches(IMAGE_VIEWER_IMAGE_SELECTOR)
}

const getImageViewerWrapper = (): HTMLElement | null => {
  return document.querySelector<HTMLElement>(IMAGE_VIEWER_WRAPPER_SELECTOR)
}

const getImageViewerImage = (wrapper: HTMLElement): HTMLImageElement | null => {
  return wrapper.querySelector<HTMLImageElement>(IMAGE_VIEWER_IMAGE_SELECTOR)
}

const getImageViewerScale = (wrapper: HTMLElement): number => {
  const transform = getImageViewerImage(wrapper)?.style.transform
  const scale = transform?.match(/scale\(([\d.]+)\)/)?.[1]
  return scale ? Number(scale) : 1
}

export const observeElementPlusImageViewerScale = (
  onScaleChange: (_scale: number) => void
): (() => void) | null => {
  const wrapper = getImageViewerWrapper()
  if (!wrapper) {
    return null
  }

  const syncScale = () => onScaleChange(getImageViewerScale(wrapper))
  const observer = new MutationObserver(syncScale)
  observer.observe(wrapper, {
    attributes: true,
    attributeFilter: ['style'],
    childList: true,
    subtree: true,
  })
  syncScale()

  return () => observer.disconnect()
}

export const requestElementPlusImageViewerFullscreen = async (): Promise<boolean> => {
  const wrapper = getImageViewerWrapper()
  if (!wrapper?.requestFullscreen) {
    return false
  }

  await wrapper.requestFullscreen()
  return true
}
