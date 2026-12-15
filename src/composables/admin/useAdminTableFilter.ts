import type {
  AdminTableDateRangeKey,
  AdminTableFilterField,
  AdminTableFilterValues,
} from '~/types/admin/table-filter'

export const emptyFilterValue = (field: AdminTableFilterField, current: unknown) => {
  if (field.empty !== undefined) return field.empty
  return Array.isArray(current) ? [] : ''
}

export const isFilterValueEmpty = (value: unknown, empty: unknown = '') => {
  if (value === undefined || value === null || value === '') return true
  if (Array.isArray(value)) return value.length === 0 || value.every((item) => !item)
  return JSON.stringify(value) === JSON.stringify(empty)
}

export const countActiveFilters = (
  values: AdminTableFilterValues,
  fields: AdminTableFilterField[]
) => fields.filter((field) => !isFilterValueEmpty(values[field.prop], field.empty)).length

// 与列表接口的 GMT+8 日历日一致。选择器接收本地 Date，传输时只取年月日。
const businessDates = (days: number, now: Date): [string, string] => {
  const end = new Date(now.getTime() + 8 * 60 * 60 * 1000)
  const start = new Date(end)
  start.setUTCDate(end.getUTCDate() - days + 1)
  return [start.toISOString().slice(0, 10), end.toISOString().slice(0, 10)]
}

const shortcut = (text: string, days: number) => ({
  text,
  value: () => businessDates(days, new Date()).map((date) => new Date(date + 'T00:00:00')),
})

export const tableDatePicker = {
  valueFormat: 'YYYY-MM-DD',
  shortcuts: [
    shortcut('最近一周', 7),
    shortcut('最近一个月', 30),
    shortcut('最近三个月', 90),
    shortcut('最近半年', 180),
    shortcut('最近一年', 365),
  ],
}

const PRESET_DAYS: Record<Exclude<AdminTableDateRangeKey, 'all' | 'custom'>, number> = {
  today: 1,
  '7d': 7,
  '30d': 30,
}

export const buildDateRange = (key: AdminTableDateRangeKey, now = new Date()): string[] => {
  if (key === 'all' || key === 'custom') return []
  return businessDates(PRESET_DAYS[key], now)
}

export const detectDateRangeKey = (range: unknown): AdminTableDateRangeKey => {
  if (isFilterValueEmpty(range)) return 'all'
  const value = JSON.stringify(range)
  const preset = (Object.keys(PRESET_DAYS) as (keyof typeof PRESET_DAYS)[]).find(
    (key) => JSON.stringify(buildDateRange(key)) === value
  )
  return preset ?? 'custom'
}

export const formatDateRangeFilter = (value: unknown) => {
  if (!Array.isArray(value)) return String(value ?? '')
  const [start, end] = value as string[]
  return `${start ? start.slice(0, 10) : '不限'} 至 ${end ? end.slice(0, 10) : '不限'}`
}
