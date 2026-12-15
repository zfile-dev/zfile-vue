import type { StorageTypeInfo } from '~/types/admin/storage'
import type { PageParams } from '~/types/pagination'
import type { ShareEntry, ShareLinkInfo } from '~/types/share'

export interface StorageOption {
  enable?: boolean
  type?: StorageTypeInfo
  key: string
  name: string
  [key: string]: unknown
}

export type LinkListMode = 'user' | 'admin'

export interface LinkListTableProps {
  mode?: LinkListMode
  storageList?: StorageOption[]
  activeStorageKey?: string
  active?: boolean
  embeddedInDialog?: boolean
  autoFetch?: boolean
}

export interface LinkListStatus {
  loading: boolean
  firstLoadCompleted: boolean
}

export type LinkListTableEmit = {
  (_e: 'status-change', _status: LinkListStatus): void
  (_e: 'total-change', _total: number): void
}

export type LinkListFilters = {
  keyword: string
  status: string
  storageKey: string
  createDate: string[]
}

export interface LinkListQueryParams extends PageParams {
  status: string
  keyword?: string
  storageKey?: string
  createDateStart?: string
  createDateEnd?: string
  [key: string]: unknown
}

export type LinkListRow = Record<string, unknown> & {
  storageKey?: string
}

export type ShareListRow = Omit<ShareLinkInfo, 'storageKey' | 'shareEntries'> & {
  storageKey?: string
  shareEntries: ShareEntry[]
}
