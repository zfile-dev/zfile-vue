import type { FileListItem } from '~/stores/file-data'

export interface VideoTrack {
  source?: FileListItem
  /** 文件名，同时作为列表内的唯一 key */
  name: string
  url?: string
  path?: string
  size?: number
  time?: string
  hasSubtitle?: boolean
  hasDanmuku?: boolean
}

export type VideoStageStatus = 'loading' | 'ready' | 'error'

/** 布局由宿主决定，弹窗的可用宽度可能小于视口。 */
export type VideoPlayerLayout = 'desktop' | 'mobile'
