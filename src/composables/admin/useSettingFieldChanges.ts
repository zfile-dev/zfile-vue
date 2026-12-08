import type { ComputedRef, MaybeRefOrGetter } from 'vue'
import { computed, toValue } from 'vue'

type FieldGroups<T> = Record<string, readonly (keyof T)[]>

export default function useSettingFieldChanges<T extends object, G extends FieldGroups<T>>(
  current: MaybeRefOrGetter<T | null>,
  getSaved: () => T | null,
  groups: G
) {
  const saved = computed(getSaved)

  const changed: ComputedRef<Record<keyof G, boolean>> = computed(() => {
    const snapshot = saved.value
    const value = toValue(current)
    const result = {} as Record<keyof G, boolean>
    for (const name of Object.keys(groups) as (keyof G)[]) {
      result[name] =
        !!snapshot &&
        !!value &&
        groups[name].some((key) => JSON.stringify(value[key]) !== JSON.stringify(snapshot[key]))
    }
    return result
  })

  const revert = (name: keyof G) => {
    const snapshot = saved.value
    const value = toValue(current)
    if (!snapshot || !value) return
    for (const key of groups[name]) {
      const savedValue = snapshot[key]
      value[key] = savedValue === undefined ? savedValue : JSON.parse(JSON.stringify(savedValue))
    }
  }

  const countChanged = (names: readonly (keyof G)[]) =>
    names.filter((name) => changed.value[name]).length

  const rowBinding = (name: keyof G) => ({
    modified: changed.value[name],
    onRevert: () => revert(name),
  })

  return { changed, revert, countChanged, rowBinding }
}
