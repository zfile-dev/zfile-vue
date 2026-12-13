import { nextTick, onScopeDispose } from 'vue'
import type { InputInstance } from 'element-plus'
import { isMobile } from '~/utils/models/window'

export const useInputAutofocus = (
  target: () => InputInstance | HTMLInputElement | HTMLTextAreaElement | undefined,
  enabled: () => boolean = () => true
) => {
  let disposed = false
  onScopeDispose(() => {
    disposed = true
  })

  return async () => {
    const previousFocus = document.activeElement
    await nextTick()
    if (disposed || isMobile.value || !enabled() || document.activeElement !== previousFocus) return
    const control = target()
    const input =
      control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement
        ? control
        : (control?.input ?? control?.textarea)
    if (!input || input.disabled || input.readOnly || !input.getClientRects().length) return
    input.focus({ preventScroll: true })
  }
}

export async function focusInvalidInput(form: { $el: HTMLElement }) {
  await nextTick()
  form.$el
    .querySelector<HTMLElement>(
      '.el-form-item.is-error :is(input:not([type="hidden"]),textarea,button):not(:disabled)'
    )
    ?.focus()
}
