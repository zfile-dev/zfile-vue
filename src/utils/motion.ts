export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const getScrollBehavior = (preferred: ScrollBehavior = 'smooth'): ScrollBehavior =>
  prefersReducedMotion() ? 'instant' : preferred
