import type { FileListItem } from '~/stores/file-data'
import type { TimeGroupBucket, TimeGroupRule, TimeUnit } from './types'
import { FOLDER_BUCKET_KEY, collectBuckets } from './bucketBuilder'

const FALLBACK_KEY = '__unknown__'
const FALLBACK_LABEL = '未知时间'

const timeCache = new Map<string, number | null>()

const unitToMs: Record<TimeUnit, number> = {
  minute: 60_000,
  hour: 3_600_000,
  day: 86_400_000,
  week: 604_800_000,
  month: 2_592_000_000,
  year: 31_536_000_000,
}

export function parseTimeToMs(timeStr: string): number | null {
  const raw = (typeof timeStr === 'string' ? timeStr : '').trim()
  if (!raw || raw === '-') return null

  const cached = timeCache.get(raw)
  if (cached !== undefined) return cached

  // Safari 兼容：yyyy-MM-dd → yyyy/MM/dd
  const normalized = raw.replace(/-/g, '/')
  const ts = new Date(normalized).getTime()
  const result = Number.isNaN(ts) ? null : ts
  timeCache.set(raw, result)
  return result
}

export function matchRule(timeMs: number | null, rule: TimeGroupRule, now: number): boolean {
  if (!rule || !rule.enabled) return false

  if (rule.mode === 'unknown') return timeMs === null

  if (timeMs === null) return false

  if (rule.mode === 'relative') {
    if (!rule.relativeValue || !rule.relativeUnit) return false
    const ms = unitToMs[rule.relativeUnit] ?? 0
    if (ms <= 0) return false
    const start = now - rule.relativeValue * ms
    return timeMs >= start && timeMs <= now
  }

  if (rule.mode === 'absolute') {
    const startMs = parseTimeToMs(rule.startAt || '')
    const endMs = parseTimeToMs(rule.endAt || '')
    if (startMs === null || endMs === null || startMs > endMs) return false
    return timeMs >= startMs && timeMs <= endMs
  }

  return false
}

export function buildBuckets(
  items: FileListItem[],
  rules: TimeGroupRule[],
  includeFolder: boolean
): TimeGroupBucket[] {
  const now = Date.now()
  const activeRules = (rules || [])
    .filter((r) => r && r.enabled !== false)
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

  const unknownRule = activeRules.find((r) => r.mode === 'unknown' || r.matchUnknown)
  const orderMap = new Map(activeRules.map((r, i) => [r.id, r.order ?? i]))

  const buckets = collectBuckets(items, includeFolder, (item) => {
    const timeMs = parseTimeToMs(item.time || '')
    const matched = activeRules.find((rule) => matchRule(timeMs, rule, now))
    if (matched) {
      return { key: matched.id, label: matched.label, ruleId: matched.id }
    }
    return {
      key: unknownRule?.id || FALLBACK_KEY,
      label: unknownRule?.label || FALLBACK_LABEL,
      ruleId: unknownRule?.id || null,
    }
  })

  return buckets.sort((a, b) => {
    const aOrd = a.key === FOLDER_BUCKET_KEY ? -1 : (orderMap.get(a.ruleId || '') ?? Infinity)
    const bOrd = b.key === FOLDER_BUCKET_KEY ? -1 : (orderMap.get(b.ruleId || '') ?? Infinity)
    return aOrd - bOrd
  })
}
