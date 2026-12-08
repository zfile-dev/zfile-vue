import type { Ref } from 'vue'

const KEYBOARD_SCROLL_STEP = 54
const KEYBOARD_SCROLL_PIXELS_PER_SECOND = 864
const KEYBOARD_SCROLL_DELAY = 210

interface UsePdfKeyboardScrollOptions {
  scrollContainerRef: Ref<HTMLElement | null>
  isLoading: Ref<boolean>
}

export default function usePdfKeyboardScroll({
  scrollContainerRef,
  isLoading,
}: UsePdfKeyboardScrollOptions) {
  let keyboardScrollDirection = 0
  let keyboardScrollDelayTimer: ReturnType<typeof setTimeout> | null = null
  let keyboardScrollAnimationFrame: number | null = null
  let keyboardScrollLastTime = 0
  let keyboardScrollStarted = false
  let keyboardScrollOriginalBehavior: string | null = null

  const scrollPdfContainer = (delta: number) => {
    const containerElement = scrollContainerRef.value
    if (!containerElement) {
      return
    }
    containerElement.scrollTop += delta
  }

  const lockKeyboardScrollBehavior = () => {
    const containerElement = scrollContainerRef.value
    if (!containerElement) {
      return
    }
    if (keyboardScrollOriginalBehavior === null) {
      keyboardScrollOriginalBehavior = containerElement.style.scrollBehavior || ''
    }
    containerElement.style.scrollBehavior = 'auto'
  }

  const unlockKeyboardScrollBehavior = () => {
    const containerElement = scrollContainerRef.value
    if (!containerElement || keyboardScrollOriginalBehavior === null) {
      return
    }
    containerElement.style.scrollBehavior = keyboardScrollOriginalBehavior
    keyboardScrollOriginalBehavior = null
  }

  const stopKeyboardScrollLoop = () => {
    keyboardScrollDirection = 0
    keyboardScrollLastTime = 0
    keyboardScrollStarted = false

    if (keyboardScrollDelayTimer) {
      clearTimeout(keyboardScrollDelayTimer)
      keyboardScrollDelayTimer = null
    }

    if (keyboardScrollAnimationFrame) {
      window.cancelAnimationFrame(keyboardScrollAnimationFrame)
      keyboardScrollAnimationFrame = null
    }

    unlockKeyboardScrollBehavior()
  }

  const runKeyboardScrollFrame = (timestamp: number) => {
    if (isLoading.value || !keyboardScrollDirection) {
      keyboardScrollAnimationFrame = null
      return
    }

    const deltaMs = keyboardScrollLastTime ? timestamp - keyboardScrollLastTime : 16
    keyboardScrollLastTime = timestamp

    const delta = (KEYBOARD_SCROLL_PIXELS_PER_SECOND * deltaMs) / 1000
    scrollPdfContainer(keyboardScrollDirection * delta)
    keyboardScrollAnimationFrame = window.requestAnimationFrame(runKeyboardScrollFrame)
  }

  const startKeyboardScrollLoop = (direction: number) => {
    stopKeyboardScrollLoop()
    lockKeyboardScrollBehavior()
    keyboardScrollDirection = direction

    keyboardScrollDelayTimer = setTimeout(() => {
      keyboardScrollStarted = true
      keyboardScrollLastTime = 0
      keyboardScrollAnimationFrame = window.requestAnimationFrame(runKeyboardScrollFrame)
    }, KEYBOARD_SCROLL_DELAY)
  }

  const getArrowScrollDirectionFromEvent = (event: KeyboardEvent) => {
    if (event.key === 'ArrowUp') {
      return -1
    }
    if (event.key === 'ArrowDown') {
      return 1
    }
    return 0
  }

  const isKeyboardEditElement = () => {
    const activeElement = document.activeElement
    if (!activeElement) {
      return false
    }

    const activeTagName = activeElement.tagName
    if (activeTagName === 'INPUT' || activeTagName === 'TEXTAREA') {
      return true
    }

    if (activeElement instanceof HTMLElement) {
      return activeElement.isContentEditable
    }

    return false
  }

  const handlePdfScrollKeydown = (event: KeyboardEvent) => {
    if (isLoading.value) return

    const direction = getArrowScrollDirectionFromEvent(event)
    if (!direction) {
      return
    }

    if (isKeyboardEditElement()) {
      return
    }

    event.preventDefault()
    if (keyboardScrollDirection === direction) {
      return
    }
    startKeyboardScrollLoop(direction)
  }

  const handlePdfScrollKeyup = (event: KeyboardEvent) => {
    const direction = getArrowScrollDirectionFromEvent(event)
    if (!direction) {
      return
    }
    if (direction === keyboardScrollDirection) {
      const shouldSingleStep = !keyboardScrollStarted
      stopKeyboardScrollLoop()
      if (shouldSingleStep) {
        scrollPdfContainer(direction * KEYBOARD_SCROLL_STEP)
      }
    }
  }

  const handlePdfScrollBlur = () => {
    stopKeyboardScrollLoop()
  }

  watch(isLoading, (value) => {
    if (value) {
      stopKeyboardScrollLoop()
    }
  })

  onMounted(() => {
    window.addEventListener('keydown', handlePdfScrollKeydown, {
      passive: false,
    })
    window.addEventListener('keyup', handlePdfScrollKeyup)
    window.addEventListener('blur', handlePdfScrollBlur)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handlePdfScrollKeydown)
    window.removeEventListener('keyup', handlePdfScrollKeyup)
    window.removeEventListener('blur', handlePdfScrollBlur)
    stopKeyboardScrollLoop()
  })
}
