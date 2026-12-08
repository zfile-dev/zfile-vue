import { formatLocalDateTime } from '~/utils'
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

const startOfDay = (offsetDays: number) => {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - offsetDays)
  return date
}

const endOfToday = () => {
  const date = new Date()
  date.setHours(23, 59, 59, 0)
  return date
}

const PRESET_OFFSETS: Record<Exclude<AdminTableDateRangeKey, 'all' | 'custom'>, number> = {
  today: 0,
  '7d': 6,
  '30d': 29,
}

export const buildDateRange = (key: AdminTableDateRangeKey): string[] => {
  if (key === 'all' || key === 'custom') return []
  return [
    formatLocalDateTime(startOfDay(PRESET_OFFSETS[key])) ?? '',
    formatLocalDateTime(endOfToday()) ?? '',
  ]
}

export const detectDateRangeKey = (range: unknown): AdminTableDateRangeKey => {
  if (isFilterValueEmpty(range)) return 'all'
  const value = JSON.stringify(range)
  const preset = (Object.keys(PRESET_OFFSETS) as (keyof typeof PRESET_OFFSETS)[]).find(
    (key) => JSON.stringify(buildDateRange(key)) === value
  )
  return preset ?? 'custom'
}

export const formatDateRangeFilter = (value: unknown) => {
  if (!Array.isArray(value)) return String(value ?? '')
  const [start, end] = value as string[]
  return `${start ? start.slice(0, 10) : '不限'} 至 ${end ? end.slice(0, 10) : '不限'}`
}
