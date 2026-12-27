import { onScopeDispose, watch, type Ref } from 'vue'
import type { StorageItem } from '../types'

export function useStorageProbeRequest(storageItem: Ref<StorageItem>, onReset: () => void) {
  let version = 0

  const reset = () => {
    version++
    onReset()
  }

  watch(
    () => [
      storageItem.value.id,
      storageItem.value.type,
      storageItem.value.reauthorized,
      storageItem.value.storageSourceAllParam,
    ],
    reset,
    { deep: true, flush: 'sync' }
  )
  onScopeDispose(reset)

  const begin = () => {
    const requestVersion = ++version
    return () => requestVersion === version
  }

  return { begin, reset }
}
