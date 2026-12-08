import type { FileListItem } from '~/stores/file-data'
import type { TimeGroupBucket } from './types'

export const FOLDER_BUCKET_KEY = '__folder__'
const FOLDER_BUCKET_LABEL = '文件夹'

export interface BucketTarget {
  key: string
  label: string
  ruleId: string | null
}

export function collectBuckets(
  items: FileListItem[],
  includeFolder: boolean,
  classify: (_item: FileListItem) => BucketTarget
): TimeGroupBucket[] {
  const bucketMap = new Map<string, TimeGroupBucket>()

  for (const item of items || []) {
    if (!item || item.type === 'BACK') continue

    const target: BucketTarget =
      !includeFolder && item.type === 'FOLDER'
        ? { key: FOLDER_BUCKET_KEY, label: FOLDER_BUCKET_LABEL, ruleId: null }
        : classify(item)
    let bucket = bucketMap.get(target.key)
    if (!bucket) {
      bucket = { ...target, collapsed: false, count: 0, items: [] }
      bucketMap.set(target.key, bucket)
    }
    bucket.items.push(item)
    bucket.count = bucket.items.length
  }

  return Array.from(bucketMap.values())
}

export function sortBucketsByKeyOrder(
  buckets: TimeGroupBucket[],
  keyOrder: string[]
): TimeGroupBucket[] {
  return buckets.sort((a, b) => keyOrder.indexOf(a.key) - keyOrder.indexOf(b.key))
}
