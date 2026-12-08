import { ref, type Ref } from 'vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import Sortable from 'sortablejs'
import { isMobile } from '~/utils'
import { normalizeRouteValue } from '~/utils/route-value'
import useSavedListSnapshot from './utils/use-saved-list-snapshot'

interface SortableLike {
  destroy: () => void
}

interface StorageRuleListResponse<T> {
  data?: T[]
}

export interface UseStorageRuleListOptions<T> {
  route: RouteLocationNormalizedLoaded
  load: (_storageId: string) => Promise<StorageRuleListResponse<T>>
  save: (_storageId: string, _payload: unknown[]) => Promise<unknown>
  isComplete: (_rule: T) => boolean
  createItem: (_context: { storageId: string; length: number }) => T
  normalize?: (_rule: T) => T
  buildPayload?: (_list: T[]) => unknown[]
}

export default function useStorageRuleList<T>(options: UseStorageRuleListOptions<T>) {
  const toast = useToast()
  const list = ref<T[]>([]) as Ref<T[]>
  const loading = ref(false)
  const saving = ref(false)
  const dataLoaded = ref(false)
  const { dirty, markSaved, resetToSaved } = useSavedListSnapshot(list)

  let sortableIns: SortableLike | null = null

  const destroySortable = () => {
    if (!sortableIns) return
    sortableIns.destroy()
    sortableIns = null
  }

  const currentStorageId = normalizeRouteValue(options.route.params.storageId)

  const loadData = () => {
    dataLoaded.value = false
    loading.value = true
    return options
      .load(currentStorageId)
      .then((response) => {
        const data = response.data || []
        list.value = options.normalize ? data.map((rule) => options.normalize!(rule)) : data
        markSaved()
        dataLoaded.value = true
      })
      .finally(() => {
        loading.value = false
      })
  }

  const setSort = (container: HTMLElement) => {
    destroySortable()
    sortableIns = Sortable.create(container, {
      handle: '[data-storage-rule-drag-handle]',
      animation: 150,
      delay: isMobile.value ? 300 : 0,
      onEnd: (e) => {
        const oldIndex = e.oldIndex ?? -1
        const newIndex = e.newIndex ?? -1
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return
        const targetRow = list.value.splice(oldIndex, 1)[0]
        if (!targetRow) return
        list.value.splice(newIndex, 0, targetRow)
      },
    }) as SortableLike
  }

  const saveData = () => {
    const notFill = list.value.find((value) => {
      if (!options.isComplete(value)) {
        toast.warning('请检查数据填写是否完整')
        return true
      }
      return false
    })

    if (notFill) return

    saving.value = true
    const payload = options.buildPayload ? options.buildPayload(list.value) : list.value
    options
      .save(currentStorageId, payload)
      .then(() => {
        markSaved()
        toast.success('保存成功')
      })
      .finally(() => {
        saving.value = false
      })
  }

  const resetData = () => {
    resetToSaved()
    toast.success('已恢复为保存前状态')
  }

  const addItem = () => {
    list.value.push(options.createItem({ storageId: currentStorageId, length: list.value.length }))
  }

  const deleteItem = (index: number) => {
    list.value.splice(index, 1)
  }

  const moveUp = (index: number) => {
    if (index === 0) return
    const item = list.value.splice(index, 1)[0]
    if (!item) return
    list.value.splice(index - 1, 0, item)
  }

  const moveDown = (index: number) => {
    if (index >= list.value.length - 1) return
    const item = list.value.splice(index, 1)[0]
    if (!item) return
    list.value.splice(index + 1, 0, item)
  }

  return {
    loading,
    saving,
    dirty,
    dataLoaded,
    loadData,
    resetData,
    list,
    addItem,
    deleteItem,
    moveUp,
    moveDown,
    setSort,
    destroySortable,
    saveData,
  }
}

export type StorageRuleListState<T> = ReturnType<typeof useStorageRuleList<T>>
