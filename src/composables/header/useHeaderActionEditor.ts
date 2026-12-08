import { computed, ref, watch, type Ref } from 'vue'
import type { ActionCatalogItem } from '~/types/action-bar'
import type {
  HeaderActionCatalogItem,
  HeaderActionPartition,
  HeaderActionPresentation,
  HeaderActionZone,
} from '~/types/header-action'
import {
  headerZoneKeys,
  canPlaceHeaderAction,
  placeHeaderAction,
  setHeaderActionPresentation,
} from '~/utils/header-actions'
import { buildHeaderPartition } from '~/composables/header/useHeaderActionCustomize'

export default function useHeaderActionEditor(
  visible: Ref<boolean>,
  catalog: Ref<ActionCatalogItem[]>
) {
  const draft = ref<HeaderActionPartition>({
    primaryGroups: [],
    more: [],
    hidden: [],
    presentations: {},
  })
  const initial = ref('')
  const draggedKey = ref('')
  const dropZone = ref<HeaderActionZone | null>(null)
  const dropBeforeKey = ref<string | undefined>()
  const dragPreview = ref<HTMLElement>()
  const hasChanges = computed(() => JSON.stringify(draft.value) !== initial.value)
  const itemsIn = (zone: HeaderActionZone): HeaderActionCatalogItem[] => {
    const byKey = new Map(catalog.value.map((item) => [item.key, item]))
    return headerZoneKeys(draft.value, zone).flatMap((key) => {
      const item = byKey.get(key)
      return item ? [{ ...item, presentation: draft.value.presentations[key] }] : []
    })
  }
  const endDrag = () => {
    draggedKey.value = ''
    dropZone.value = null
    dropBeforeKey.value = undefined
  }
  const startDrag = (item: ActionCatalogItem, event: DragEvent) => {
    draggedKey.value = item.key
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', item.key)
      if (dragPreview.value) {
        dragPreview.value.textContent = item.label
        event.dataTransfer.setDragImage(dragPreview.value, -24, -16)
      }
    }
  }
  const markDrop = (zone: HeaderActionZone, beforeKey?: string) => {
    if (!draggedKey.value) return
    if (!canPlaceHeaderAction(draggedKey.value, zone)) {
      dropZone.value = null
      dropBeforeKey.value = undefined
      return
    }
    dropZone.value = zone
    dropBeforeKey.value = beforeKey
  }
  const moveTo = (key: string, zone: HeaderActionZone, beforeKey?: string) => {
    draft.value = placeHeaderAction(draft.value, key, zone, beforeKey)
  }
  const setPresentation = (key: string, presentation: HeaderActionPresentation) => {
    draft.value = setHeaderActionPresentation(draft.value, key, presentation)
  }
  const drop = (zone: HeaderActionZone, beforeKey?: string) => {
    if (!draggedKey.value) return
    if (!canPlaceHeaderAction(draggedKey.value, zone)) {
      endDrag()
      return
    }
    moveTo(draggedKey.value, zone, beforeKey)
    endDrag()
  }
  const dropMarked = (zone: HeaderActionZone) => {
    if (dropZone.value === zone) drop(zone, dropBeforeKey.value)
  }
  const moveBy = (key: string, zone: HeaderActionZone, direction: -1 | 1) => {
    const keys = headerZoneKeys(draft.value, zone)
    const index = keys.indexOf(key)
    if (index < 0 || index + direction < 0 || index + direction >= keys.length) return
    moveTo(key, zone, direction === -1 ? keys[index - 1] : keys[index + 2])
  }
  watch(
    visible,
    (value) => {
      endDrag()
      if (value) {
        draft.value = buildHeaderPartition(catalog.value)
        initial.value = JSON.stringify(draft.value)
      }
    },
    { immediate: true }
  )
  return {
    draft,
    hasChanges,
    draggedKey,
    dropZone,
    dropBeforeKey,
    dragPreview,
    itemsIn,
    startDrag,
    endDrag,
    markDrop,
    moveTo,
    setPresentation,
    drop,
    dropMarked,
    moveBy,
  }
}
