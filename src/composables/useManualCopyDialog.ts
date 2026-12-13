import { readonly, ref } from 'vue'

const visible = ref(false)
const content = ref('')
const selectionVersion = ref(0)
let activeSignal: AbortSignal | undefined

const close = () => {
  activeSignal?.removeEventListener('abort', close)
  activeSignal = undefined
  visible.value = false
  content.value = ''
}

export const openManualCopyDialog = (text: string, signal?: AbortSignal) => {
  if (signal?.aborted) return
  activeSignal?.removeEventListener('abort', close)
  activeSignal = signal
  activeSignal?.addEventListener('abort', close)
  content.value = text
  selectionVersion.value += 1
  visible.value = true
}

export const useManualCopyDialog = () => ({
  visible: readonly(visible),
  content: readonly(content),
  selectionVersion: readonly(selectionVersion),
  close,
})
