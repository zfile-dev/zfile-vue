export type AdminTableSkeletonCell =
  | 'text'
  | 'avatar'
  | 'file'
  | 'badge'
  | 'switch'
  | 'input'
  | 'checkbox'
  | 'actions'
  | 'buttons'

export interface AdminTableSkeletonColumn {
  width?: number
  minWidth?: number
  type?: AdminTableSkeletonCell
  lines?: 1 | 2 | 3
  actionCount?: number
  align?: 'left' | 'center' | 'right'
  fixed?: 'right'
  label?: boolean
  hoverActions?: boolean
}

export interface AdminTableSkeletonCard {
  identity: 'avatar' | 'file'
  fields: number
  height: number
  trailing?: 'badge' | 'switch'
  separated?: boolean
}
