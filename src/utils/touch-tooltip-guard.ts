const TOUCH_MOUSE_WINDOW_MS = 1000
const TOOLTIP_TRIGGER_CLASS = 'el-tooltip__trigger'
const INTERACTIVE_SELECTOR = [
  'button',
  'a[href]',
  '[role="button"]',
  '[role="menuitem"]',
  '[role="tab"]',
  '[role="switch"]',
  'input',
  'select',
  'textarea',
  '.el-backtop',
].join(',')

let lastTouchAt = Number.NEGATIVE_INFINITY
let lastTouchTarget: Element | null = null
let installed = false

const rememberTouch = (event: PointerEvent) => {
  if (event.pointerType === 'mouse') return
  lastTouchAt = event.timeStamp
  lastTouchTarget = event.target instanceof Element ? event.target : null
}

const blockTouchTooltip = (event: MouseEvent) => {
  if (event.timeStamp - lastTouchAt > TOUCH_MOUSE_WINDOW_MS) return
  const trigger = event.target
  if (!(trigger instanceof Element) || !trigger.classList.contains(TOOLTIP_TRIGGER_CLASS)) return
  const control = lastTouchTarget?.closest(INTERACTIVE_SELECTOR)
  if (!control || (!trigger.contains(control) && !control.contains(trigger))) return
  event.stopImmediatePropagation()
}

export function installTouchTooltipGuard() {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('pointerdown', rememberTouch, { capture: true, passive: true })
  window.addEventListener('pointerup', rememberTouch, { capture: true, passive: true })
  document.addEventListener('mouseenter', blockTouchTooltip, true)
}
