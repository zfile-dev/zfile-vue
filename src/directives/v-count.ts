import type { Directive, DirectiveBinding } from 'vue'

interface CountEl extends HTMLElement {
  _cv?: number
  _cvRaf?: number | null
}

const fmt = (n: number) => n.toLocaleString('en-US')

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false

const animateCount = (el: CountEl, from: number, to: number, dur = 520) => {
  if (el._cvRaf) cancelAnimationFrame(el._cvRaf)
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / dur)
    el.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3))))
    el._cv = to
    el._cvRaf = t < 1 ? requestAnimationFrame(step) : null
  }
  el._cvRaf = requestAnimationFrame(step)
}

const toNumber = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0

export const vCount: Directive<CountEl, number> = {
  mounted(el, binding: DirectiveBinding<number>) {
    const value = toNumber(binding.value)
    if (reduceMotion()) {
      el._cv = value
      el.textContent = fmt(value)
      return
    }
    animateCount(el, 0, value)
  },
  updated(el, binding: DirectiveBinding<number>) {
    const value = toNumber(binding.value)
    if (value === el._cv) return
    if (reduceMotion()) {
      el._cv = value
      el.textContent = fmt(value)
      return
    }
    animateCount(el, el._cv ?? 0, value)
  },
  unmounted(el) {
    if (el._cvRaf) cancelAnimationFrame(el._cvRaf)
  },
}

export default vCount
