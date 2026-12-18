import type { Ref } from 'vue'
import useDarks from '~/composables/useDarks'

type TurnstileWidgetId = string | number

interface TurnstileRenderOptions {
  action?: string
  callback?: (_token: string) => void
  'error-callback'?: (_errorCode?: string) => boolean | void
  'expired-callback'?: () => void
  sitekey: string
  size?: 'normal' | 'flexible' | 'compact'
  theme?: 'auto' | 'dark' | 'light'
}

type TurnstileWidgetSize = 'flexible' | 'compact'

interface TurnstileApi {
  render: (_container: HTMLElement, _options: TurnstileRenderOptions) => TurnstileWidgetId
  reset: (_widgetId?: TurnstileWidgetId) => void
  remove: (_widgetId?: TurnstileWidgetId) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const DEFAULT_TURNSTILE_ACTION = 'login'
const TURNSTILE_SCRIPT_ID = 'zfile-turnstile-script'
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const TURNSTILE_FLEXIBLE_MIN_WIDTH = 300
const TURNSTILE_RENDER_DEBOUNCE_MS = 300

const getTurnstileWidgetSize = (container: HTMLElement): TurnstileWidgetSize => {
  return container.clientWidth < TURNSTILE_FLEXIBLE_MIN_WIDTH ? 'compact' : 'flexible'
}

const syncTurnstileWidth = (container: HTMLElement, size: TurnstileWidgetSize) => {
  const widgetRoot = container.firstElementChild as HTMLElement | null
  const iframe = container.querySelector('iframe') as HTMLIFrameElement | null

  if (size === 'compact') {
    widgetRoot?.style.removeProperty('width')
    widgetRoot?.style.removeProperty('max-width')
    iframe?.style.removeProperty('width')
    iframe?.style.setProperty('max-width', '100%')
    return
  }

  widgetRoot?.style.setProperty('width', '100%')
  widgetRoot?.style.setProperty('max-width', '100%')
  iframe?.style.setProperty('width', '100%')
  iframe?.style.setProperty('max-width', '100%')
}

const settleTurnstileRender = (
  container: HTMLElement,
  size: TurnstileWidgetSize,
  onSettled: () => void
) => {
  window.requestAnimationFrame(() => {
    syncTurnstileWidth(container, size)
    onSettled()
  })
}

let turnstileScriptPromise: Promise<TurnstileApi> | null = null

const loadTurnstileScript = () => {
  if (window.turnstile) {
    return Promise.resolve(window.turnstile)
  }

  if (turnstileScriptPromise) {
    return turnstileScriptPromise
  }

  turnstileScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        if (window.turnstile) {
          resolve(window.turnstile)
          return
        }
        reject(new Error('Turnstile 脚本加载完成，但 window.turnstile 不存在'))
      })
      existingScript.addEventListener('error', () => {
        turnstileScriptPromise = null
        reject(new Error('Turnstile 脚本加载失败'))
      })
      return
    }

    const script = document.createElement('script')
    script.id = TURNSTILE_SCRIPT_ID
    script.src = TURNSTILE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => {
      if (window.turnstile) {
        resolve(window.turnstile)
        return
      }
      turnstileScriptPromise = null
      reject(new Error('Turnstile 脚本加载完成，但 window.turnstile 不存在'))
    }
    script.onerror = () => {
      turnstileScriptPromise = null
      reject(new Error('Turnstile 脚本加载失败'))
    }
    document.head.appendChild(script)
  })

  return turnstileScriptPromise
}

export default function useTurnstile(
  containerRef: Ref<HTMLElement | null | undefined>,
  action = DEFAULT_TURNSTILE_ACTION,
  errorMessages?: Readonly<Record<string, string>>
) {
  const { isDark } = useDarks()
  const turnstileToken = ref('')
  const turnstileReady = ref(false)
  const turnstileLoading = ref(false)
  const turnstileError = ref('')
  const turnstileWidgetSize = ref<TurnstileWidgetSize>('flexible')
  const widgetId = ref<TurnstileWidgetId | null>(null)
  const currentSiteKey = ref('')

  const clearState = () => {
    turnstileError.value = ''
    turnstileToken.value = ''
    turnstileReady.value = false
  }

  const removeTurnstile = async ({
    preserveLoading = false,
  }: { preserveLoading?: boolean } = {}) => {
    const container = unref(containerRef)
    if (!container) {
      clearState()
      widgetId.value = null
      if (!preserveLoading) {
        turnstileLoading.value = false
      }
      return
    }

    if (widgetId.value !== null) {
      try {
        const api = await loadTurnstileScript()
        api.remove(widgetId.value)
      } catch {
        // 清理旧组件失败时，仍需继续清空容器。
      }
    }

    container.innerHTML = ''
    widgetId.value = null
    clearState()
    if (!preserveLoading) {
      turnstileLoading.value = false
    }
  }

  const renderTurnstile = async (siteKey: string) => {
    const container = unref(containerRef)
    if (!container || !siteKey) {
      return
    }

    currentSiteKey.value = siteKey
    turnstileLoading.value = true
    turnstileError.value = ''
    turnstileWidgetSize.value = getTurnstileWidgetSize(container)
    await removeTurnstile({ preserveLoading: true })

    try {
      const api = await loadTurnstileScript()
      widgetId.value = api.render(container, {
        sitekey: siteKey,
        action,
        size: turnstileWidgetSize.value,
        theme: isDark.value ? 'dark' : 'light',
        callback: (token: string) => {
          turnstileError.value = ''
          turnstileToken.value = token
          turnstileReady.value = true
          settleTurnstileRender(container, turnstileWidgetSize.value, () => {
            turnstileLoading.value = false
          })
        },
        'expired-callback': () => {
          turnstileToken.value = ''
          turnstileReady.value = false
        },
        'error-callback': (errorCode?: string) => {
          turnstileToken.value = ''
          turnstileReady.value = false
          const message = (errorCode && errorMessages?.[errorCode]) || '验证失败'
          turnstileError.value = errorCode ? `${message} (${errorCode})` : message
          turnstileLoading.value = false
          return true
        },
      })
      settleTurnstileRender(container, turnstileWidgetSize.value, () => {
        turnstileLoading.value = false
      })
    } catch (error) {
      console.error('[Turnstile] 组件渲染失败:', error)
      turnstileLoading.value = false
      turnstileError.value = error instanceof Error ? error.message : '组件渲染失败'
      widgetId.value = null
    }
  }

  const resetTurnstile = async () => {
    const container = unref(containerRef)
    if (widgetId.value === null) {
      clearState()
      turnstileLoading.value = false
      return
    }

    try {
      const api = await loadTurnstileScript()
      clearState()
      turnstileLoading.value = true
      api.reset(widgetId.value)
      if (container) {
        settleTurnstileRender(container, turnstileWidgetSize.value, () => {
          turnstileLoading.value = false
        })
      } else {
        turnstileLoading.value = false
      }
    } catch (error) {
      console.error('[Turnstile] 组件重置失败:', error)
      turnstileLoading.value = false
    }
  }

  const retryTurnstile = () => {
    if (currentSiteKey.value) {
      turnstileError.value = ''
      turnstileLoading.value = true
      nextTick(() => {
        void renderTurnstile(currentSiteKey.value)
      })
    }
  }

  watch(isDark, () => {
    if (widgetId.value !== null && currentSiteKey.value) {
      void renderTurnstile(currentSiteKey.value)
    }
  })

  let scheduledRenderTimer: number | undefined

  const cancelScheduledRender = () => {
    window.clearTimeout(scheduledRenderTimer)
    scheduledRenderTimer = undefined
  }

  const scheduleTurnstileRender = (siteKey: string) => {
    cancelScheduledRender()
    scheduledRenderTimer = window.setTimeout(() => {
      scheduledRenderTimer = undefined
      nextTick(() => void renderTurnstile(siteKey))
    }, TURNSTILE_RENDER_DEBOUNCE_MS)
  }

  const cleanup = () => {
    cancelScheduledRender()
    void removeTurnstile()
  }

  return {
    turnstileToken,
    turnstileReady,
    turnstileLoading,
    turnstileError,
    turnstileWidgetSize,
    renderTurnstile,
    scheduleTurnstileRender,
    cancelScheduledRender,
    resetTurnstile,
    retryTurnstile,
    removeTurnstile,
    cleanup,
  }
}
