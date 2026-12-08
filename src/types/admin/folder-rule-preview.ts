export interface FolderRulePreviewItem {
  name: string
  visibleFullPath: string
  matchedRuleIndex?: number | null
}

export interface FolderRulePreviewResult {
  path: string
  rootPath: string
  truncated: boolean
  exempt: boolean
  current?: FolderRulePreviewItem | null
  items: FolderRulePreviewItem[]
}
