import { readonly, ref } from 'vue'

const visible = ref(false)
const content = ref('')
const selectionVersion = ref(0)

export const openManualCopyDialog = (text: string) => {
  content.value = text
  selectionVersion.value += 1
  visible.value = true
}

export const useManualCopyDialog = () => {
  const close = () => {
    visible.value = false
  }

  return {
    visible: readonly(visible),
    content: readonly(content),
    selectionVersion: readonly(selectionVersion),
    close,
  }
}
