const ERROR_ROW_SELECTOR = '.zf-admin-setting-row--error, .zf-admin-setting-field--error'
const INVALID_FIELD_SELECTOR = '.zf-admin-setting-row__field--invalid'
const FIELD_ERROR_SELECTOR = '.zf-admin-setting-field--error'
const CONTROL_SELECTOR = 'input:not([type="hidden"]):not([disabled]), textarea:not([disabled])'
const FOCUSABLE_SELECTOR = `${CONTROL_SELECTOR}, [tabindex]:not([tabindex="-1"]), button:not([disabled])`
const LOCATE_TIMEOUT_MS = 1000

export const focusFirstSettingError = () => {
  const deadline = performance.now() + LOCATE_TIMEOUT_MS
  const locate = () => {
    const row = document.querySelector<HTMLElement>(ERROR_ROW_SELECTOR)
    if (!row) {
      if (performance.now() < deadline) requestAnimationFrame(locate)
      return
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    row.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' })
    const errorField = row.matches(FIELD_ERROR_SELECTOR)
      ? row
      : row.querySelector<HTMLElement>(FIELD_ERROR_SELECTOR)
    const target =
      row.querySelector<HTMLElement>(`:is(${CONTROL_SELECTOR})[aria-invalid="true"]`) ??
      row.querySelector<HTMLElement>(`${INVALID_FIELD_SELECTOR} :is(${CONTROL_SELECTOR})`) ??
      row.querySelector<HTMLElement>(`${INVALID_FIELD_SELECTOR} :is(${FOCUSABLE_SELECTOR})`) ??
      errorField?.querySelector<HTMLElement>(CONTROL_SELECTOR) ??
      row.querySelector<HTMLElement>(`.zf-admin-setting-row__side :is(${FOCUSABLE_SELECTOR})`) ??
      row.querySelector<HTMLElement>(`.zf-admin-setting-row__body :is(${FOCUSABLE_SELECTOR})`) ??
      row.querySelector<HTMLElement>(CONTROL_SELECTOR)
    target?.focus({ preventScroll: true })
  }
  requestAnimationFrame(locate)
}

export default function useSaveValidation<K extends string>(
  collect: () => Partial<Record<K, string>>
) {
  const attempted = ref(false)
  const errors = computed<Partial<Record<K, string>>>(() => (attempted.value ? collect() : {}))
  const errorCount = computed(() => Object.values(errors.value).filter(Boolean).length)

  const errorOf = (name: K) => errors.value[name] || ''

  const validate = () => {
    attempted.value = true
    if (errorCount.value === 0) {
      attempted.value = false
      return true
    }
    focusFirstSettingError()
    return false
  }

  const reset = () => {
    attempted.value = false
  }

  return { errors, errorCount, errorOf, validate, reset }
}
