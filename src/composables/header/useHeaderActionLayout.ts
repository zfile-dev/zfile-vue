import { computed, type ComputedRef, type Ref } from 'vue'
import { buildHeaderPartition } from '~/composables/header/useHeaderActionCustomize'
import { fitHeaderActions, headerZoneKeys } from '~/utils/header-actions'
import type { HeaderAction } from '~/types/header-action'

export default function useHeaderActionLayout(
  actions: ComputedRef<HeaderAction[]>,
  availableWidth: Ref<number>,
  widths: Ref<Map<string, number>>,
  moreWidth: Ref<number>,
  gap: Ref<number>
) {
  const catalog = computed(() =>
    actions.value.map((action) => ({
      key: action.key,
      label: action.label,
      icon: action.icon,
      scope: 'global' as const,
      group: action.group,
      order: action.order,
    }))
  )
  const partition = computed(() => buildHeaderPartition(catalog.value))
  const visibleActions = computed(() =>
    actions.value
      .filter((item) => item.visible !== false)
      .map((item) => ({
        ...item,
        presentation: partition.value.presentations[item.key],
      }))
  )
  const layout = computed(() => {
    const visible = new Map(visibleActions.value.map((item) => [item.key, item]))
    const pick = (keys: string[]) =>
      keys.flatMap((key) => {
        const item = visible.get(key)
        return item ? [item] : []
      })
    const candidates = pick(headerZoneKeys(partition.value, 'primary'))
    const more = pick(partition.value.more)
    const { primary, overflow } = fitHeaderActions(
      candidates,
      widths.value,
      availableWidth.value,
      moreWidth.value,
      gap.value,
      more.length > 0
    )
    return { primary, overflow, more }
  })
  return {
    catalog,
    visibleActions,
    primaryActions: computed(() => layout.value.primary),
    overflowActions: computed(() => layout.value.overflow),
    moreActions: computed(() => layout.value.more),
    showMore: computed(() => layout.value.more.length > 0 || layout.value.overflow.length > 0),
  }
}
