export const CHART_PALETTE = {
  indigo: '#6366f1',
  emerald: '#10b981',
  amber: '#f59e0b',
  sky: '#0ea5e9',
  rose: '#f43f5e',
  violet: '#8b5cf6',
  slate: '#64748b',
} as const

export type ChartPaletteKey = keyof typeof CHART_PALETTE
