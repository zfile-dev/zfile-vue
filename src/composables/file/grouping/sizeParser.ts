import type { FileListItem } from '~/stores/file-data'
import type { TimeGroupBucket } from './types'
import { FOLDER_BUCKET_KEY, collectBuckets, sortBucketsByKeyOrder } from './bucketBuilder'

const KB = 1024
const MB = KB * 1024
const GB = MB * 1024

interface SizeRange {
  key: string
  label: string
  min: number
  max: number
}

const SIZE_RANGES: SizeRange[] = [
  { key: 'huge', label: '超大文件 (≥1GB)', min: GB, max: Infinity },
  { key: 'large', label: '大文件 (100MB-1GB)', min: 100 * MB, max: GB },
  { key: 'medium', label: '中文件 (10-100MB)', min: 10 * MB, max: 100 * MB },
  { key: 'small', label: '小文件 (1-10MB)', min: MB, max: 10 * MB },
  { key: 'tiny', label: '极小文件 (<1MB)', min: 0, max: MB },
  { key: 'unknown', label: '未知大小', min: -1, max: -1 },
]

const sizeRangeMap = new Map(SIZE_RANGES.map((r) => [r.key, r] as const))

function classifySize(size: number | undefined | null): string {
  if (size === undefined || size === null || Number.isNaN(size) || size < 0) return 'unknown'
  for (const range of SIZE_RANGES) {
    if (range.key === 'unknown') continue
    if (size >= range.min && size < range.max) return range.key
  }
  return 'unknown'
}

export function buildSizeBuckets(items: FileListItem[], includeFolder: boolean): TimeGroupBucket[] {
  const buckets = collectBuckets(items, includeFolder, (item) => {
    const range = sizeRangeMap.get(classifySize(item.size)) || sizeRangeMap.get('unknown')!
    return { key: range.key, label: range.label, ruleId: range.key }
  })
  return sortBucketsByKeyOrder(buckets, [FOLDER_BUCKET_KEY, ...SIZE_RANGES.map((r) => r.key)])
}
