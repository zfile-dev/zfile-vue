import type { FileListItem } from '~/stores/file-data'
import type { TimeGroupBucket } from './types'
import { getFileType } from '~/utils'
import { FOLDER_BUCKET_KEY, collectBuckets, sortBucketsByKeyOrder } from './bucketBuilder'

interface TypeCategory {
  key: string
  label: string
  fileTypes: string[]
}

const TYPE_CATEGORIES: TypeCategory[] = [
  { key: 'image', label: '图片', fileTypes: ['image'] },
  { key: 'video', label: '视频', fileTypes: ['video'] },
  { key: 'audio', label: '音频', fileTypes: ['audio'] },
  {
    key: 'document',
    label: '文档',
    fileTypes: ['text', 'pdf', 'office', 'document', 'kkfileview'],
  },
  { key: 'archive', label: '压缩包', fileTypes: ['archive'] },
  { key: 'executable', label: '可执行', fileTypes: ['executable'] },
  { key: 'three3d', label: '3D 模型', fileTypes: ['three3d'] },
  { key: 'other', label: '其他', fileTypes: [] },
]

const fileTypeToCategoryMap = new Map<string, string>()
for (const cat of TYPE_CATEGORIES) {
  for (const ft of cat.fileTypes) {
    fileTypeToCategoryMap.set(ft, cat.key)
  }
}

const categoryMap = new Map(TYPE_CATEGORIES.map((c) => [c.key, c] as const))

function classifyFileType(item: FileListItem): string {
  const ft = getFileType(item.name) || item.fileType
  if (!ft) return 'other'
  return fileTypeToCategoryMap.get(ft) || 'other'
}

export function buildTypeBuckets(items: FileListItem[], includeFolder: boolean): TimeGroupBucket[] {
  const buckets = collectBuckets(items, includeFolder, (item) => {
    const cat = categoryMap.get(classifyFileType(item)) || categoryMap.get('other')!
    return { key: cat.key, label: cat.label, ruleId: cat.key }
  })
  return sortBucketsByKeyOrder(buckets, [FOLDER_BUCKET_KEY, ...TYPE_CATEGORIES.map((c) => c.key)])
}
