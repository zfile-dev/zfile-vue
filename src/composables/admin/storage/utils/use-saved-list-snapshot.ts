import { computed, shallowRef, type Ref } from 'vue'

const cloneList = <T>(value: T[]): T[] => JSON.parse(JSON.stringify(value)) as T[]

export default function useSavedListSnapshot<T>(list: Ref<T[]>) {
  const savedSnapshot = shallowRef<T[]>([])
  const dirty = computed(() => JSON.stringify(list.value) !== JSON.stringify(savedSnapshot.value))

  const markSaved = () => {
    savedSnapshot.value = cloneList(list.value)
  }

  const resetToSaved = () => {
    list.value = cloneList(savedSnapshot.value)
  }

  return {
    dirty,
    markSaved,
    resetToSaved,
  }
}
