import { reactive } from 'vue'

type TimeUnit = 's' | 'm' | 'h' | 'd' | 'w' | 'M' | 'y' | 'forever'

interface TimeItem {
  value: number
  unit: TimeUnit
}

export const getUnitMax = (unit: TimeUnit): number => {
  switch (unit) {
    case 's':
      return 59
    case 'm':
      return 59
    case 'h':
      return 23
    case 'd':
      return 31
    case 'w':
      return 52
    case 'M':
      return 12
    case 'y':
      return 100
    case 'forever':
      return 99999999
    default:
      return 0
  }
}

export const generateSeconds = (item: TimeItem): number => {
  if (!item) return 0
  if (!item.value) return 0
  if (!item.unit) return 0
  if (item.unit === 'forever') return -1
  const value = parseInt(item.value.toString())
  switch (item.unit) {
    case 's':
      return value
    case 'm':
      return value * 60
    case 'h':
      return value * 60 * 60
    case 'd':
      return value * 60 * 60 * 24
    case 'w':
      return value * 60 * 60 * 24 * 7
    case 'M':
      return value * 60 * 60 * 24 * 30
    case 'y':
      return value * 60 * 60 * 24 * 365
    default:
      return 0
  }
}

interface Shortcut {
  text: string
  value: () => [Date, Date]
}

export const shortcuts: Shortcut[] = [
  {
    text: '最近一周',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 7)
      return [start, end]
    },
  },
  {
    text: '最近一个月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 30)
      return [start, end]
    },
  },
  {
    text: '最近三个月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 90)
      return [start, end]
    },
  },
  {
    text: '最近半年',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 180)
      return [start, end]
    },
  },
  {
    text: '最近一年',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 365)
      return [start, end]
    },
  },
]

export const pad2 = (n: number) => String(n).padStart(2, '0')

export interface FormatClockOptions {
  padHours?: boolean
}

export const formatClock = (seconds: number, options: FormatClockOptions = {}): string => {
  const padHours = options.padHours ?? false
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) {
    return `${padHours ? pad2(h) : h}:${pad2(m)}:${pad2(s)}`
  }
  return `${padHours ? pad2(m) : m}:${pad2(s)}`
}

export const formatUptime = (seconds?: number | null): string => {
  if (seconds === undefined || seconds === null) return '-'
  const s = Math.max(0, Math.floor(seconds))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d > 0) return `${d} 天 ${h} 小时`
  if (h > 0) return `${h} 小时 ${m} 分钟`
  if (m > 0) return `${m} 分钟`
  return `${s} 秒`
}

export const formatLocalDateTime = (date: Date | string | number) => {
  if (!date) return null
  const d = new Date(date)
  const yyyy = d.getFullYear()
  const MM = pad2(d.getMonth() + 1)
  const dd = pad2(d.getDate())
  const HH = pad2(d.getHours())
  const mm = pad2(d.getMinutes())
  const ss = pad2(d.getSeconds())
  return `${yyyy}-${MM}-${dd} ${HH}:${mm}:${ss}`
}

// 相对日期文案：按本地 0 点起的日历日差计算，避免跨日不足 24h 显示"今天"
export const formatRelativeDay = (dateStr?: string): string => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.round((startOfToday - startOfDate) / (1000 * 60 * 60 * 24))
  if (days <= 0) return '今天'
  if (days === 1) return '昨天'
  if (days < 7) return `${days} 天前`
  return date.toLocaleDateString('zh-CN')
}

export const formatRelativeTime = (input: string | number | null | undefined): string => {
  if (!input) return '-'
  const d = typeof input === 'number' ? new Date(input) : new Date(input.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return '-'
  const diff = Date.now() - d.getTime()
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 3600 * 1000) return `${Math.floor(diff / (60 * 1000))} 分钟前`
  if (diff < 86400 * 1000) return `${Math.floor(diff / (3600 * 1000))} 小时前`
  return `${Math.floor(diff / (86400 * 1000))} 天前`
}

export const formatTimeUntil = (input: string | number | null | undefined): string => {
  if (!input) return ''
  const d = typeof input === 'number' ? new Date(input) : new Date(input.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return ''
  const diff = d.getTime() - Date.now()
  if (diff <= 0) return ''
  if (diff < 3600 * 1000) return `${Math.max(1, Math.ceil(diff / (60 * 1000)))} 分钟后`
  if (diff < 86400 * 1000) return `${Math.floor(diff / (3600 * 1000))} 小时后`
  return `${Math.floor(diff / (86400 * 1000))} 天后`
}

export const isDateTimeBeforeCurrentMinute = (dateTime: string) => {
  const targetDate = new Date(dateTime.replace(/-/g, '/'))
  const targetTime = targetDate.getTime()
  if (Number.isNaN(targetTime)) return false

  const currentMinute = new Date()
  currentMinute.setSeconds(0, 0)
  return targetTime < currentMinute.getTime()
}

export const disablePastDates = (time: Date) => {
  return time.getTime() < Date.now()
}

export const defaultTime = reactive<[Date, Date]>([
  new Date(0, 0, 0, 0, 0, 0),
  new Date(0, 0, 0, 23, 59, 59),
])
export const dateValueFormat = 'YYYY-MM-DD HH:mm:ss'
