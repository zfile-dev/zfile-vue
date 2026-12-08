export interface AdminTableFilterField {
  prop: string
  label: string
  empty?: unknown
  format?: (_value: unknown) => string
}

export type AdminTableFilterValues = Record<string, unknown>

export type AdminTableDateRangeKey = 'all' | 'today' | '7d' | '30d' | 'custom'
