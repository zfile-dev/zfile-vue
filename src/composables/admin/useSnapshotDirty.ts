import type { MaybeRefOrGetter } from 'vue'
import { computed, ref, toValue } from 'vue'

interface UseSnapshotDirtyOptions {
  paused?: MaybeRefOrGetter<boolean>
}

export default function useSnapshotDirty<T>(
  getSnapshot: () => T,
  options: UseSnapshotDirtyOptions = {}
) {
  const savedSnapshot = ref<string | null>(null)

  const hasSaved = computed(() => savedSnapshot.value !== null)
  const dirty = computed(
    () =>
      savedSnapshot.value !== null &&
      !toValue(options.paused) &&
      JSON.stringify(getSnapshot()) !== savedSnapshot.value
  )

  const markSaved = (snapshot: T = getSnapshot()) => {
    savedSnapshot.value = JSON.stringify(snapshot)
  }

  const getSaved = (): T | null =>
    savedSnapshot.value === null ? null : (JSON.parse(savedSnapshot.value) as T)

  return { dirty, hasSaved, markSaved, getSaved }
}
