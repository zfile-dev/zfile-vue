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

/** 以表单快照为基准，保留显式的 false、0、空串和空数组。 */
export const changedFields = <T extends object>(draft: T, saved: T): Partial<T> => {
  const result: Partial<T> = {}
  for (const key of Object.keys(draft) as (keyof T)[]) {
    if (JSON.stringify(draft[key]) !== JSON.stringify(saved[key])) result[key] = draft[key]
  }
  return result
}
