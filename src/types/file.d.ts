type FileItemType = 'FILE' | 'FOLDER' | 'BACK' | 'ROOT'

interface FileItem {
  name: string
  displayName?: string
  path: string
  url: string
  type: FileItemType
  size: number
  time: string
  preview: boolean | null
  icon?: string
  fileType?: string
  availablePreviewers?: Array<{ key: string; name?: string; label?: string }>
  favorited?: boolean | null
  favoriteId?: number | null
  thumbnailUrl?: string | null
}
