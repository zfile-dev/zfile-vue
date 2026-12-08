import type { DirectoryCacheInfo } from '~/types/home'

export interface SortChangePayload {
  prop?: string | null
  order?: string | null
}

export interface FileListResponse<TFile = FileItem> {
  data: {
    files?: TFile[]
    passwordPattern?: string
    cache?: DirectoryCacheInfo | null
  }
}

export interface PopPasswordResult {
  value: string
  checkbox: boolean
}
