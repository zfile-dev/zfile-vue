export type StorageFilterMode = 'hidden' | 'inaccessible' | 'disable_download'

export interface StorageFilterPreviewItem {
  name: string
  type: 'FILE' | 'FOLDER'
  visibleFullPath: string
  hidden: boolean
  accessDenied: boolean
  downloadDenied: boolean
  matchedRuleIndexes: number[]
  parentDownloadRuleIndexes: number[]
}

export interface StorageFilterPreviewResult {
  path: string
  rootPath: string
  truncated: boolean
  exempt: boolean
  current?: StorageFilterPreviewItem | null
  items: StorageFilterPreviewItem[]
}
