import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { isNotMobile } from '~/utils'
import { getScrollBehavior } from '~/utils/motion'
import { getRuleEffectiveStatus } from '~/utils/models/rule-effective-status'
import { initRuleSort } from './utils/rule-sort-init'
import type { StorageRuleListState } from './useStorageRuleList'

type RuleRecord = {
  id?: number
  description?: string
  expression?: string
  matchMode?: string
  matchTarget?: string
  effectiveStartTime?: string
  effectiveEndTime?: string
  storageId?: string | number
}

interface ValidatableForm {
  validate: () => Promise<unknown>
}

export interface UseStorageRulePageOptions<T extends RuleRecord> {
  feature: string
  route: RouteLocationNormalizedLoaded
  ruleList: StorageRuleListState<T>
  normalizeRule: (_rule: T) => T
  buildExpression: (
    _matchMode?: T['matchMode'],
    _matchTarget?: string,
    _expression?: string
  ) => string
  createEmptyRule: (_storageId: number) => T
}

export const STORAGE_RULE_FOLDER_MODES = [
  'FOLDER_ONLY',
  'FOLDER_AND_CHILDREN',
  'FOLDER_AND_DESCENDANTS',
]

export const formatRulePriority = (index: number) => String(index + 1).padStart(2, '0')

export default function useStorageRulePage<T extends RuleRecord>(
  options: UseStorageRulePageOptions<T>
) {
  const { feature, route, ruleList, normalizeRule, buildExpression } = options
  const { list, setSort, deleteItem, resetData, destroySortable, loadData } = ruleList

  const initSort = (scene: string) => {
    initRuleSort({
      scene,
      feature,
      isPc: isNotMobile.value,
      list: list.value,
      setSort,
    })
  }

  const restoreData = () => {
    resetData()
    initSort('restore-saved')
  }

  const highlightedIndex = ref<number>()
  let highlightTimer: ReturnType<typeof setTimeout> | undefined

  const locateRule = (index: number) => {
    highlightedIndex.value = index
    if (highlightTimer) clearTimeout(highlightTimer)
    highlightTimer = setTimeout(() => {
      highlightedIndex.value = undefined
    }, 2700)
    nextTick(() => {
      const target =
        document.querySelectorAll('[data-storage-rule-table] .el-table__body tbody tr')[index] ??
        document.querySelectorAll('[data-storage-rule-cards] > *')[index]
      target?.scrollIntoView({ block: 'nearest', behavior: getScrollBehavior() })
    })
  }

  const tableRowClassName = ({ row, rowIndex }: { row: T; rowIndex: number }) => {
    const classes: string[] = []
    if (rowIndex === highlightedIndex.value) {
      classes.push('success-row')
    }
    if (getRuleEffectiveStatus(row.effectiveStartTime, row.effectiveEndTime).dimmed) {
      classes.push('rule-row--inactive')
    }
    return classes.join(' ')
  }

  const handleDelete = (index: number) => {
    if (import.meta.env.DEV) {
      console.debug('[storage-rule] 删除规则', {
        feature,
        index,
        total: list.value.length,
      })
    }
    deleteItem(index)
  }

  const dialogVisible = ref(false)
  const isEditMode = ref(false)
  const isCopyMode = ref(false)
  const currentRow = ref<T | null>(null) as Ref<T | null>
  const editingIndex = ref(-1)
  const formRef = ref<ValidatableForm>()
  const pathPickerVisible = ref(false)
  const pathPickerRootPath = ref('/')
  const dialogTitle = computed(() => {
    if (isEditMode.value) return '编辑规则'
    return isCopyMode.value ? '复制规则' : '新增规则'
  })

  const openRulePathPicker = () => {
    pathPickerVisible.value = true
  }

  const confirmRulePath = (path: string) => {
    if (currentRow.value) {
      currentRow.value.matchTarget = path
    }
  }

  const openEditor = (row: T, index: number) => {
    isEditMode.value = true
    isCopyMode.value = false
    editingIndex.value = index
    currentRow.value = { ...normalizeRule(row) }
    dialogVisible.value = true
  }

  const copyRule = (row: T, index: number) => {
    const copiedRule = { ...normalizeRule(row) }
    delete copiedRule.id
    isEditMode.value = false
    isCopyMode.value = true
    editingIndex.value = -1
    currentRow.value = {
      ...copiedRule,
      storageId: Number(route.params.storageId),
    }
    dialogVisible.value = true

    if (import.meta.env.DEV) {
      console.debug('[storage-rule] 复制规则草稿', {
        feature,
        index,
        total: list.value.length,
      })
    }
  }

  const handleAdd = () => {
    isEditMode.value = false
    isCopyMode.value = false
    editingIndex.value = -1
    currentRow.value = options.createEmptyRule(Number(route.params.storageId))
    dialogVisible.value = true
  }

  const normalizeCurrentRowBeforeSave = () => {
    const row = currentRow.value
    if (!row) return
    if (row.matchMode === 'CUSTOM_GLOB') {
      row.matchTarget = row.expression
      return
    }
    row.expression = buildExpression(row.matchMode, row.matchTarget, row.expression)
    if (row.matchMode === 'ROOT_ONLY') {
      row.matchTarget = '/'
    }
  }

  const saveRule = async () => {
    try {
      await formRef.value?.validate()
    } catch {
      return
    }
    normalizeCurrentRowBeforeSave()
    const row = currentRow.value
    if (!row) return
    const action = isCopyMode.value ? 'copy' : editingIndex.value === -1 ? 'add' : 'edit'
    if (editingIndex.value === -1) {
      list.value.push(row)
    } else {
      list.value[editingIndex.value] = { ...row }
    }
    if (import.meta.env.DEV) {
      console.debug('[storage-rule] 保存规则', {
        feature,
        action,
        total: list.value.length,
      })
    }
    dialogVisible.value = false
    isCopyMode.value = false
    initSort('save-rule')
  }

  watch(isNotMobile, () => initSort('terminal-layout-changed'))

  watch(ruleList.dataLoaded, (loaded) => {
    if (loaded) initSort('rules-loaded')
  })
  onMounted(loadData)

  onBeforeUnmount(() => {
    if (highlightTimer) clearTimeout(highlightTimer)
    destroySortable()
  })

  return {
    highlightedIndex,
    locateRule,
    tableRowClassName,
    handleDelete,
    formatPriority: formatRulePriority,
    restoreData,
    dialogVisible,
    isEditMode,
    currentRow,
    formRef,
    pathPickerVisible,
    pathPickerRootPath,
    dialogTitle,
    openRulePathPicker,
    confirmRulePath,
    openEditor,
    copyRule,
    handleAdd,
    saveRule,
  }
}
