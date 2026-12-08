import { computed, type ComputedRef, type Ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import type { FileListItem } from '~/stores/file-data'
import { buildBuckets } from './grouping/timeParser'
import { buildSizeBuckets } from './grouping/sizeParser'
import { buildTypeBuckets } from './grouping/typeParser'
import { defaultTimeRules } from './grouping/defaults'
import { generateAutoRules } from './grouping/autoRules'
import type {
  FileGroupingSetting,
  GroupedFileList,
  GroupMode,
  TableGroupHeaderRow,
  TableRenderRow,
  TimeGroupBucket,
  TimeGroupRule,
} from './grouping/types'

interface CollapseStateMap {
  [scopeKey: string]: Record<string, boolean>
}

interface UseFileGroupingOptions {
  sourceList: Ref<FileListItem[]>
  viewType: string
  setting: Ref<FileGroupingSetting | null | undefined>
  storageKey: Ref<string | undefined>
  currentPath: Ref<string | undefined>
}

const COLLAPSE_STORAGE_KEY = 'zfile-group-collapse'
const collapseStateStorage = useStorage<CollapseStateMap>(COLLAPSE_STORAGE_KEY, {})
registerUserPreference({ key: COLLAPSE_STORAGE_KEY, ref: collapseStateStorage })
const autoModeLogCache = new Map<string, string>()

function buildScopeKey(
  viewType: string,
  sk: string | undefined,
  path: string | undefined,
  mode: GroupMode
): string {
  return `${mode}::${viewType}::${sk || '-'}::${path || '/'}`
}

function normalizeRules(rules: TimeGroupRule[] | undefined): TimeGroupRule[] {
  const src = Array.isArray(rules) && rules.length > 0 ? rules : defaultTimeRules
  return src.map((r) => ({ ...r })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

function normalizeGroupMode(mode: unknown): GroupMode {
  return mode === 'time' || mode === 'size' || mode === 'type' ? mode : 'time'
}

export const isGroupHeaderRow = (row: TableRenderRow): row is TableGroupHeaderRow =>
  (row as TableGroupHeaderRow).__groupHeader === true

export default function useFileGrouping(options: UseFileGroupingOptions): {
  grouped: ComputedRef<GroupedFileList>
  toggleGroup: (key: string) => void
  revealItem: (name: string, type: string) => void
  expandAll: () => void
  collapseAll: () => void
} {
  const { sourceList, viewType, setting, storageKey, currentPath } = options

  const resolvedSetting = computed<FileGroupingSetting>(() => {
    const s = setting.value
    return {
      enabled: !!s?.enabled,
      mode: normalizeGroupMode(s?.mode),
      includeFolder: !!s?.includeFolder,
      autoMode: s?.autoMode !== false,
      timeRules: normalizeRules(s?.timeRules),
    }
  })

  const scopeKey = computed(() =>
    buildScopeKey(viewType, storageKey.value, currentPath.value, resolvedSetting.value.mode)
  )

  const getCollapseState = (): Record<string, boolean> =>
    collapseStateStorage.value[scopeKey.value] || {}

  const setCollapseState = (next: Record<string, boolean>) => {
    collapseStateStorage.value = { ...collapseStateStorage.value, [scopeKey.value]: next }
  }

  const grouped = computed<GroupedFileList>(() => {
    const rawList = Array.isArray(sourceList.value) ? sourceList.value : []
    const backRows: FileListItem[] = []
    const normalRows: FileListItem[] = []
    for (const item of rawList) {
      if (item?.type === 'BACK') backRows.push(item)
      else normalRows.push(item)
    }

    const gs = resolvedSetting.value
    let buckets: TimeGroupBucket[]

    if (!gs.enabled) {
      buckets = [
        {
          key: 'all',
          label: '全部文件',
          ruleId: null,
          collapsed: false,
          count: normalRows.length,
          items: normalRows,
        },
      ]
    } else if (gs.mode === 'size') {
      buckets = buildSizeBuckets(normalRows, gs.includeFolder)
    } else if (gs.mode === 'type') {
      buckets = buildTypeBuckets(normalRows, gs.includeFolder)
    } else {
      let rulesToUse = gs.timeRules
      if (gs.autoMode) {
        const autoRules = generateAutoRules(normalRows, gs.timeRules)
        if (autoRules.length > 0) {
          rulesToUse = autoRules
          const logSignature = autoRules.map((rule) => rule.id).join('|')
          if (autoModeLogCache.get(scopeKey.value) !== logSignature) {
            autoModeLogCache.set(scopeKey.value, logSignature)
            console.info('[file-grouping] auto-mode activated', {
              scopeKey: scopeKey.value,
              sourceCount: normalRows.length,
              rulesCount: autoRules.length,
            })
          }
        } else {
          autoModeLogCache.delete(scopeKey.value)
        }
      }
      buckets = buildBuckets(normalRows, rulesToUse, gs.includeFolder)
    }

    if (buckets.length === 0) {
      buckets = [
        { key: 'all', label: '全部文件', ruleId: null, collapsed: false, count: 0, items: [] },
      ]
    }

    const collapseState = getCollapseState()
    const merged = buckets.map((b) => ({ ...b, collapsed: !!collapseState[b.key] }))

    const visibleItems = merged.flatMap((b) => (b.collapsed ? [] : b.items))

    const tableRows: TableRenderRow[] = [...backRows]
    for (const bucket of merged) {
      const header: TableGroupHeaderRow = {
        __groupHeader: true,
        __groupKey: bucket.key,
        __groupLabel: bucket.label,
        __groupCount: bucket.count,
        __collapsed: bucket.collapsed,
      }
      tableRows.push(header)
      if (!bucket.collapsed) tableRows.push(...bucket.items)
    }

    return { buckets: merged, tableRows, visibleItems }
  })

  const toggleGroup = (key: string) => {
    if (!key) return
    const next = { ...getCollapseState() }
    next[key] = !next[key]
    setCollapseState(next)
    if (import.meta.env.DEV) {
      console.log('[file-grouping] toggle', { key, collapsed: next[key], scopeKey: scopeKey.value })
    }
  }

  const revealItem = (name: string, type: string) => {
    if (!resolvedSetting.value.enabled) return
    const bucket = grouped.value.buckets.find((b) =>
      b.items.some((it) => it.name === name && (!type || it.type === type))
    )
    if (bucket?.collapsed) {
      toggleGroup(bucket.key)
    }
  }

  const expandAll = () => {
    const next = { ...getCollapseState() }
    for (const b of grouped.value.buckets) next[b.key] = false
    setCollapseState(next)
  }

  const collapseAll = () => {
    const next = { ...getCollapseState() }
    for (const b of grouped.value.buckets) next[b.key] = true
    setCollapseState(next)
  }

  return { grouped, toggleGroup, revealItem, expandAll, collapseAll }
}
