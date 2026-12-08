import type { FileListItem } from '~/stores/file-data'

export type GroupMode = 'time' | 'size' | 'type'

export type TimeRangeMode = 'relative' | 'absolute' | 'unknown'
export type TimeUnit = 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year'

export interface TimeGroupRule {
  id: string
  label: string
  enabled: boolean
  order: number
  mode: TimeRangeMode
  relativeValue?: number
  relativeUnit?: TimeUnit
  startAt?: string
  endAt?: string
  matchUnknown?: boolean
}

export interface TimeGroupBucket {
  key: string
  label: string
  ruleId: string | null
  collapsed: boolean
  count: number
  items: FileListItem[]
}

export interface TableGroupHeaderRow {
  __groupHeader: true
  __groupKey: string
  __groupLabel: string
  __groupCount: number
  __collapsed: boolean
}

export type TableRenderRow = FileListItem | TableGroupHeaderRow

export interface GroupedFileList {
  buckets: TimeGroupBucket[]
  tableRows: TableRenderRow[]
  visibleItems: FileListItem[]
}

export interface FileGroupingSetting {
  enabled: boolean
  mode: GroupMode
  includeFolder: boolean
  timeRules: TimeGroupRule[]
  autoMode: boolean
}
