import { isRef, onBeforeUnmount, onMounted } from 'vue'
import type { Ref } from 'vue'
import { isEditableTarget } from '~/utils/dom-target'

type HotkeyHandler = () => void | Promise<void>
type HotkeyScope = HTMLElement | null | Ref<HTMLElement | null> | (() => HTMLElement | null)

interface UseAudioPlayerHotkeysOptions {
  enabled: boolean | Ref<boolean> | (() => boolean)
  scope?: HotkeyScope
  requireScopeFocus?: boolean
  onTogglePlay?: HotkeyHandler
  onSeekBackward?: HotkeyHandler
  onSeekForward?: HotkeyHandler
  onPlayPrev?: HotkeyHandler
  onPlayNext?: HotkeyHandler
  onVolumeDown?: HotkeyHandler
  onVolumeUp?: HotkeyHandler
  onToggleMute?: HotkeyHandler
  onClose?: HotkeyHandler
  onToggleLyrics?: HotkeyHandler
  onTogglePlaylist?: HotkeyHandler
}

export default function useAudioPlayerHotkeys({
  enabled,
  scope,
  requireScopeFocus = false,
  onTogglePlay,
  onSeekBackward,
  onSeekForward,
  onPlayPrev,
  onPlayNext,
  onVolumeDown,
  onVolumeUp,
  onToggleMute,
  onClose,
  onToggleLyrics,
  onTogglePlaylist,
}: UseAudioPlayerHotkeysOptions) {
  const canRun = () => {
    if (typeof enabled === 'function') {
      return enabled()
    }
    if (isRef(enabled)) {
      return Boolean(enabled.value)
    }
    return Boolean(enabled)
  }

  const getScopeElement = (): HTMLElement | null => {
    if (!scope) return null
    if (typeof scope === 'function') return scope()
    if (isRef(scope)) return scope.value
    return scope
  }

  const canRunInCurrentFocus = () => {
    if (!requireScopeFocus) return true
    const scopeElement = getScopeElement()
    if (!scopeElement) return false
    const activeElement = document.activeElement
    return activeElement instanceof Node ? scopeElement.contains(activeElement) : false
  }

  const isBareKey = (event: KeyboardEvent) =>
    !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey

  const isAltKey = (event: KeyboardEvent) => event.altKey && !event.ctrlKey && !event.metaKey

  const bindings: Array<{
    match: (_event: KeyboardEvent) => boolean
    handler: () => HotkeyHandler | undefined
  }> = [
    {
      match: (e) => isBareKey(e) && (e.key === ' ' || e.code === 'Space'),
      handler: () => onTogglePlay,
    },
    { match: (e) => isAltKey(e) && e.key === 'ArrowLeft', handler: () => onPlayPrev },
    { match: (e) => isAltKey(e) && e.key === 'ArrowRight', handler: () => onPlayNext },
    { match: (e) => isBareKey(e) && e.key === 'ArrowLeft', handler: () => onSeekBackward },
    { match: (e) => isBareKey(e) && e.key === 'ArrowRight', handler: () => onSeekForward },
    { match: (e) => isBareKey(e) && e.key === 'ArrowDown', handler: () => onVolumeDown },
    { match: (e) => isBareKey(e) && e.key === 'ArrowUp', handler: () => onVolumeUp },
    { match: (e) => isBareKey(e) && e.key.toLowerCase() === 'l', handler: () => onToggleLyrics },
    { match: (e) => isBareKey(e) && e.key.toLowerCase() === 'p', handler: () => onTogglePlaylist },
    { match: (e) => isBareKey(e) && e.key.toLowerCase() === 'm', handler: () => onToggleMute },
    { match: (e) => isBareKey(e) && e.key === 'Escape', handler: () => onClose },
  ]

  const handleGlobalKeydown = async (event: KeyboardEvent) => {
    if (!canRun() || event.defaultPrevented || event.repeat) {
      return
    }
    if (!canRunInCurrentFocus()) {
      return
    }
    if (isEditableTarget(event.target)) {
      return
    }

    const binding = bindings.find((item) => item.match(event))
    if (!binding) return

    event.preventDefault()
    await binding.handler()?.()
  }

  onMounted(() => {
    window.addEventListener('keydown', handleGlobalKeydown)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', handleGlobalKeydown)
  })
}
