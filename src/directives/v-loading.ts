import type { Directive, DirectiveBinding } from 'vue'
import { ElLoadingDirective } from 'element-plus'

const SHOW_DELAY = 200
const MIN_VISIBLE = 400
const LOADING_CLASS = 'zf-loading'
const DEFAULT_TEXT = '加载中'

interface LoadingEl extends HTMLElement {
  _zfLoading?: {
    active: boolean
    shownAt: number
    showTimer: number | null
    closeTimer: number | null
  }
}

interface LoadingHooks {
  mounted: (el: HTMLElement, binding: DirectiveBinding) => void
  updated: (el: HTMLElement, binding: DirectiveBinding) => void
  unmounted: (el: HTMLElement) => void
}

const base = ElLoadingDirective as unknown as LoadingHooks

const getState = (el: LoadingEl) => {
  if (!el._zfLoading) {
    el._zfLoading = { active: false, shownAt: 0, showTimer: null, closeTimer: null }
  }
  return el._zfLoading
}

const applyDefaults = (el: LoadingEl) => {
  if (!el.hasAttribute('element-loading-custom-class')) {
    el.setAttribute('element-loading-custom-class', LOADING_CLASS)
  }
  if (!el.hasAttribute('element-loading-text')) {
    el.setAttribute('element-loading-text', DEFAULT_TEXT)
  }
}

const clearTimers = (el: LoadingEl) => {
  const state = getState(el)
  if (state.showTimer !== null) {
    window.clearTimeout(state.showTimer)
    state.showTimer = null
  }
  if (state.closeTimer !== null) {
    window.clearTimeout(state.closeTimer)
    state.closeTimer = null
  }
}

const sync = (el: LoadingEl, binding: DirectiveBinding) => {
  applyDefaults(el)
  const state = getState(el)

  if (binding.value) {
    if (state.closeTimer !== null) {
      window.clearTimeout(state.closeTimer)
      state.closeTimer = null
    }
    if (state.active) {
      base.updated(el, binding)
      return
    }
    if (state.showTimer !== null) {
      return
    }
    state.showTimer = window.setTimeout(() => {
      state.showTimer = null
      state.active = true
      state.shownAt = Date.now()
      base.mounted(el, binding)
    }, SHOW_DELAY)
    return
  }

  if (state.showTimer !== null) {
    window.clearTimeout(state.showTimer)
    state.showTimer = null
  }
  if (!state.active) {
    return
  }
  const remain = Math.max(0, MIN_VISIBLE - (Date.now() - state.shownAt))
  const close = () => {
    state.closeTimer = null
    state.active = false
    base.updated(el, binding)
  }
  if (state.closeTimer !== null) {
    return
  }
  if (remain === 0) {
    close()
    return
  }
  state.closeTimer = window.setTimeout(close, remain)
}

export const vLoading: Directive<LoadingEl, unknown> = {
  mounted(el, binding) {
    sync(el, binding)
  },
  updated(el, binding) {
    sync(el, binding)
  },
  unmounted(el) {
    clearTimers(el)
    el._zfLoading = undefined
    base.unmounted(el)
  },
}

export default vLoading
