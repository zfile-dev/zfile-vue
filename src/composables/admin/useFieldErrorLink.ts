import type { MaybeRefOrGetter, Ref } from 'vue'

const MAX_LOCATE_FRAMES = 20
const INVALID_CONTROL_SELECTOR =
  '.zf-admin-setting-row__field--invalid :is(input:not([type="hidden"]), textarea)'

const linkError = (control: HTMLElement, errorId: string, linked: boolean) => {
  const tokens = (control.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((token) => token && token !== errorId)
  if (linked) tokens.push(errorId)
  if (tokens.length) control.setAttribute('aria-describedby', tokens.join(' '))
  else control.removeAttribute('aria-describedby')
  if (linked) control.setAttribute('aria-invalid', 'true')
  else control.removeAttribute('aria-invalid')
}

export default function useFieldErrorLink(
  labelFor: MaybeRefOrGetter<string>,
  error: MaybeRefOrGetter<string>,
  container?: Ref<HTMLElement | undefined>
) {
  const errorId = useId()
  let linked: HTMLElement[] = []
  let frame = 0

  const findControls = () => {
    const id = toValue(labelFor)
    if (id) {
      const control = document.getElementById(id)
      return control ? [control] : []
    }
    if (!toValue(error) || !container?.value) return []
    return Array.from(container.value.querySelectorAll<HTMLElement>(INVALID_CONTROL_SELECTOR))
  }

  const sync = (attempt = 0) => {
    cancelAnimationFrame(frame)
    const controls = findControls()
    linked
      .filter((control) => !controls.includes(control))
      .forEach((control) => {
        linkError(control, errorId, false)
      })
    linked = controls
    const hasError = !!toValue(error)
    controls.forEach((control) => linkError(control, errorId, hasError))
    if (!controls.length && (toValue(labelFor) || hasError) && attempt < MAX_LOCATE_FRAMES) {
      frame = requestAnimationFrame(() => sync(attempt + 1))
    }
  }

  watch(
    () => [toValue(labelFor), toValue(error)],
    () => sync(),
    { flush: 'post' }
  )
  onMounted(() => sync())
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    linked.forEach((control) => linkError(control, errorId, false))
  })

  return errorId
}
