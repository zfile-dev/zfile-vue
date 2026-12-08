import type { MaybeRefOrGetter } from 'vue'
import { onBeforeUnmount, onMounted, toValue } from 'vue'

export default function useBeforeUnloadGuard(dirty: MaybeRefOrGetter<boolean>) {
  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    if (!toValue(dirty)) return
    e.preventDefault()
    e.returnValue = ''
  }

  onMounted(() => {
    window.addEventListener('beforeunload', handleBeforeUnload)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', handleBeforeUnload)
  })
}
