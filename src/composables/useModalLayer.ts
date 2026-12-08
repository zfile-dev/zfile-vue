import { onBeforeUnmount, shallowReactive, toValue, watch, type MaybeRefOrGetter } from 'vue'

export type ModalLayerScope = 'file-interaction' | 'upload'

interface ModalLayerOptions {
  source: string
  blocksFileInteraction?: boolean
  blocksUpload?: boolean
  onEscape?: () => void
}

interface ModalLayerEntry {
  source: string
  blocksFileInteraction: boolean
  blocksUpload: boolean
  onEscape?: () => void
}

const activeModalLayers = shallowReactive(new Map<symbol, ModalLayerEntry>())

const handleEscape = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
  const layers = Array.from(activeModalLayers.values())
  const top = layers[layers.length - 1]
  if (!top?.onEscape) return
  event.preventDefault()
  event.stopImmediatePropagation()
  if (!event.repeat) top.onEscape()
}

export const hasBlockingModalLayer = (scope: ModalLayerScope): boolean => {
  return Array.from(activeModalLayers.values()).some((entry) => {
    return scope === 'upload' ? entry.blocksUpload : entry.blocksFileInteraction
  })
}

export const registerModalLayer = (options: ModalLayerOptions): (() => void) => {
  if (activeModalLayers.size === 0) {
    document.addEventListener('keydown', handleEscape, true)
  }
  const token = Symbol(options.source)
  activeModalLayers.set(token, {
    source: options.source,
    blocksFileInteraction: options.blocksFileInteraction !== false,
    blocksUpload: options.blocksUpload !== false,
    onEscape: options.onEscape,
  })

  let registered = true
  return () => {
    if (!registered) {
      return
    }
    registered = false
    activeModalLayers.delete(token)
    if (activeModalLayers.size === 0) {
      document.removeEventListener('keydown', handleEscape, true)
    }
  }
}

export const useModalLayerRegistration = (
  visible: MaybeRefOrGetter<boolean>,
  options: ModalLayerOptions
) => {
  let unregister: (() => void) | null = null

  const syncRegistration = (isVisible: boolean) => {
    if (isVisible && !unregister) {
      unregister = registerModalLayer(options)
      return
    }

    if (!isVisible && unregister) {
      unregister()
      unregister = null
    }
  }

  watch(() => Boolean(toValue(visible)), syncRegistration, {
    immediate: true,
    flush: 'sync',
  })

  onBeforeUnmount(() => {
    unregister?.()
    unregister = null
  })
}
