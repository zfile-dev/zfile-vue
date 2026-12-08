import { onScopeDispose, watch } from 'vue'
import { router } from '~/modules/router'
import { isMobile } from '~/utils/models/window'

interface UseDialogBackCloseOptions {
  visible: () => boolean
  enabled?: () => boolean
  close: () => void
}

interface DialogBackEntry {
  id: symbol
  active: boolean
  pushed: boolean
  closeByPop: () => void
}

const ACTIVATION_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const

const dialogBackEntries: DialogBackEntry[] = []
const historySettledCallbacks = new Set<() => void>()
let pendingProgrammaticPopStates = 0
let listening = false
let routerWasListening = true
let removeNavigationGuard: (() => void) | null = null
let consumeTimer: ReturnType<typeof setTimeout> | null = null
let waitingForActivation = false

const hasUserActivation = () => {
  const activation = (navigator as Navigator & { userActivation?: { isActive: boolean } })
    .userActivation
  return activation ? activation.isActive : true
}

const removeGlobalListenerIfIdle = () => {
  if (!listening || dialogBackEntries.length || pendingProgrammaticPopStates || consumeTimer) return
  window.removeEventListener('popstate', handleGlobalPopState)
  router.listening = routerWasListening
  removeNavigationGuard?.()
  removeNavigationGuard = null
  listening = false
}

const consumeTrailingInactiveEntries = () => {
  if (pendingProgrammaticPopStates) return
  let historyDelta = 0
  while (dialogBackEntries.length) {
    const entry = dialogBackEntries[dialogBackEntries.length - 1]
    if (entry.active) break
    dialogBackEntries.pop()
    if (entry.pushed) historyDelta += 1
  }

  if (!historyDelta) {
    removeGlobalListenerIfIdle()
    return
  }

  pendingProgrammaticPopStates += 1
  router.options.history.go(-historyDelta, false)
}

const flushScheduledConsume = () => {
  if (!consumeTimer) return
  clearTimeout(consumeTimer)
  consumeTimer = null
  consumeTrailingInactiveEntries()
}

const scheduleConsume = () => {
  if (consumeTimer) return
  consumeTimer = setTimeout(() => {
    consumeTimer = null
    consumeTrailingInactiveEntries()
  }, 0)
}

const resumeAfterActivation = () => {
  if (!hasUserActivation()) return
  stopWaitingForActivation()
  syncDialogHistory(true)
}

const stopWaitingForActivation = () => {
  if (!waitingForActivation) return
  waitingForActivation = false
  ACTIVATION_EVENTS.forEach((type) => window.removeEventListener(type, resumeAfterActivation, true))
}

const waitForActivation = () => {
  if (waitingForActivation) return
  waitingForActivation = true
  ACTIVATION_EVENTS.forEach((type) =>
    window.addEventListener(type, resumeAfterActivation, { capture: true, passive: true })
  )
}

function syncDialogHistory(requireActivation = false) {
  if (pendingProgrammaticPopStates) return
  if (!dialogBackEntries.some((entry) => entry.active && !entry.pushed)) return
  if (requireActivation && !hasUserActivation()) {
    waitForActivation()
    return
  }
  for (const entry of dialogBackEntries) {
    if (entry.pushed || !entry.active) continue
    history.pushState({ ...history.state, zfDialogBack: true }, '', location.href)
    entry.pushed = true
  }
}

function handleGlobalPopState() {
  if (pendingProgrammaticPopStates) {
    pendingProgrammaticPopStates -= 1
    consumeTrailingInactiveEntries()
    syncDialogHistory(true)
    removeGlobalListenerIfIdle()
    if (!pendingProgrammaticPopStates) {
      historySettledCallbacks.forEach((resolve) => resolve())
      historySettledCallbacks.clear()
    }
    return
  }

  const entry = dialogBackEntries.pop()
  if (!entry) {
    removeGlobalListenerIfIdle()
    return
  }

  if (entry.active) entry.closeByPop()
  if (consumeTimer) flushScheduledConsume()
  else consumeTrailingInactiveEntries()
}

const ensureGlobalListener = () => {
  if (listening) return
  routerWasListening = router.listening
  router.listening = false
  window.addEventListener('popstate', handleGlobalPopState)
  removeNavigationGuard = router.beforeEach(() => {
    flushScheduledConsume()
    if (!pendingProgrammaticPopStates) return
    return new Promise<void>((resolve) => historySettledCallbacks.add(resolve))
  })
  listening = true
}

const takeReusableHistorySlot = () => {
  for (let index = dialogBackEntries.length - 1; index >= 0; index -= 1) {
    const entry = dialogBackEntries[index]
    if (entry.active) return false
    if (entry.pushed) {
      dialogBackEntries.splice(index, 1)
      return true
    }
  }
  return false
}

const pushDialogEntry = (entry: DialogBackEntry) => {
  ensureGlobalListener()
  entry.pushed = !pendingProgrammaticPopStates && takeReusableHistorySlot()
  dialogBackEntries.push(entry)
  syncDialogHistory()
}

const deactivateDialogEntry = (id: symbol) => {
  const index = dialogBackEntries.findIndex((entry) => entry.id === id)
  if (index === -1) return
  dialogBackEntries[index].active = false
  scheduleConsume()
}

export const registerDialogBackClose = (close: () => void): (() => void) => {
  const openingUrl = location.href
  const entry: DialogBackEntry = {
    id: Symbol('dialog-back-entry'),
    active: true,
    pushed: false,
    closeByPop: () => {
      entry.pushed = false
      dialogBackEntries.push(entry)
      close()
      if (entry.active) waitForActivation()
    },
  }
  pushDialogEntry(entry)
  return () => {
    if (location.href !== openingUrl) {
      const index = dialogBackEntries.indexOf(entry)
      if (index !== -1) dialogBackEntries.splice(index, 1)
      removeGlobalListenerIfIdle()
      return
    }
    deactivateDialogEntry(entry.id)
  }
}

/** 程序关闭顶层弹窗产生的 popstate 只消费它自己的历史占位，避免误关下层弹窗。 */
export function useDialogBackClose(options: UseDialogBackCloseOptions): void {
  const { visible, enabled = () => isMobile.value, close } = options

  let unregister: (() => void) | null = null

  watch(
    visible,
    (isVisible) => {
      if (isVisible && !unregister && enabled()) {
        unregister = registerDialogBackClose(close)
      } else if (!isVisible && unregister) {
        unregister()
        unregister = null
      }
    },
    { immediate: true, flush: 'sync' }
  )

  onScopeDispose(() => {
    unregister?.()
    unregister = null
  })
}
