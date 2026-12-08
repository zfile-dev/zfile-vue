import type { FileListItem } from '~/stores/file-data'
import type { TimeGroupRule } from './types'
import { parseTimeToMs } from './timeParser'

const AUTO_MODE_MIN_FILE_COUNT = 20
const AUTO_MODE_OLDER_DAYS = 30
const AUTO_MODE_TRIGGER_RATIO = 0.8
const OLDER_RULE_ID = 'older'

const buildMonthRule = (yearMonth: string, order: number): TimeGroupRule => {
  const [year, month] = yearMonth.split('-')
  const startAt = `${year}-${month}-01 00:00:00`
  const lastDay = new Date(Number(year), Number(month), 0).getDate()
  const endAt = `${year}-${month}-${lastDay} 23:59:59`

  return {
    id: `auto-${yearMonth}`,
    label: `${year}年${Number(month)}月`,
    enabled: true,
    order,
    mode: 'absolute',
    startAt,
    endAt,
  }
}

export function generateAutoRules(
  items: FileListItem[],
  baseRules: TimeGroupRule[]
): TimeGroupRule[] {
  const now = Date.now()
  const olderThreshold = now - AUTO_MODE_OLDER_DAYS * 24 * 60 * 60 * 1000
  const activeRules = (baseRules || [])
    .filter((rule) => rule && rule.enabled !== false)
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  if (!activeRules.some((rule) => rule.id === OLDER_RULE_ID)) {
    return []
  }

  // 仅统计可解析时间的文件，避免小目录和无时间数据目录误触发
  let datedFileCount = 0
  let olderCount = 0
  const yearMonthMap = new Map<string, number>()

  for (const item of items) {
    if (!item || item.type !== 'FILE') continue
    const timeMs = parseTimeToMs(item.time || '')
    if (timeMs === null) continue
    datedFileCount++

    if (timeMs < olderThreshold) {
      olderCount++
      const date = new Date(timeMs)
      const yearMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      yearMonthMap.set(yearMonth, (yearMonthMap.get(yearMonth) || 0) + 1)
    }
  }

  if (
    datedFileCount < AUTO_MODE_MIN_FILE_COUNT ||
    olderCount / datedFileCount <= AUTO_MODE_TRIGGER_RATIO ||
    yearMonthMap.size === 0
  ) {
    return []
  }

  const generatedRules: TimeGroupRule[] = []
  const sortedYearMonths = Array.from(yearMonthMap.keys()).sort().reverse()

  for (const rule of activeRules) {
    if (rule.id !== OLDER_RULE_ID) {
      generatedRules.push({ ...rule, order: generatedRules.length + 1 })
      continue
    }

    for (const yearMonth of sortedYearMonths) {
      generatedRules.push(buildMonthRule(yearMonth, generatedRules.length + 1))
    }
  }

  return generatedRules
}
