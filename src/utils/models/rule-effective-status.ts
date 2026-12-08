import { formatLocalDateTime } from './time'

export type RuleEffectiveStatusCode =
  | 'permanent'
  | 'pending'
  | 'active'
  | 'expiring'
  | 'expired'
  | 'invalid'

type BadgeType = 'success' | 'info' | 'warning' | 'danger' | 'primary' | 'neutral'

export interface RuleEffectiveStatus {
  code: RuleEffectiveStatusCode
  label: string
  badgeType: BadgeType
  dimmed: boolean
  visible: boolean
}

const EXPIRING_SOON_MS = 7 * 24 * 60 * 60 * 1000

/** Safari 对连字符日期的解析不一致，先统一分隔符。 */
const parseDateTime = (value?: string | null): Date | null => {
  if (!value) return null
  const date = new Date(String(value).replace(/-/g, '/'))
  return Number.isNaN(date.getTime()) ? null : date
}

export const getRuleEffectiveStatus = (
  start?: string | null,
  end?: string | null,
  now: Date = new Date()
): RuleEffectiveStatus => {
  const startDate = parseDateTime(start)
  const endDate = parseDateTime(end)

  if (!startDate && !endDate) {
    return { code: 'permanent', label: '', badgeType: 'neutral', dimmed: false, visible: false }
  }

  if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
    return { code: 'invalid', label: '区间无效', badgeType: 'neutral', dimmed: true, visible: true }
  }

  const t = now.getTime()
  if (startDate && t < startDate.getTime()) {
    return { code: 'pending', label: '未开始', badgeType: 'warning', dimmed: true, visible: true }
  }
  if (endDate && t > endDate.getTime()) {
    return { code: 'expired', label: '已过期', badgeType: 'neutral', dimmed: true, visible: true }
  }
  if (endDate && endDate.getTime() - t <= EXPIRING_SOON_MS) {
    return {
      code: 'expiring',
      label: '即将过期',
      badgeType: 'warning',
      dimmed: false,
      visible: true,
    }
  }
  return { code: 'active', label: '限时生效', badgeType: 'success', dimmed: false, visible: true }
}

export const formatEffectiveRangeTooltip = (start?: string | null, end?: string | null): string => {
  const startDate = parseDateTime(start)
  const endDate = parseDateTime(end)
  const startText = startDate ? formatLocalDateTime(startDate) : '即刻'
  const endText = endDate ? formatLocalDateTime(endDate) : '永不过期'
  return `生效区间：${startText} 至 ${endText}`
}
