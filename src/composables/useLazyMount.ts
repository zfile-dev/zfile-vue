import type { WatchSource } from 'vue'

export default function useLazyMount(visible: WatchSource<boolean>) {
  const mounted = ref(false)
  watch(
    visible,
    (value) => {
      if (value) {
        mounted.value = true
      }
    },
    { immediate: true }
  )
  return mounted
}
