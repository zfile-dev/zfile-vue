export type AdminTableSkeletonCell =
  | 'text'
  | 'avatar'
  | 'file'
  | 'badge'
  | 'switch'
  | 'input'
  | 'checkbox'
  | 'actions'

export interface AdminTableSkeletonColumn {
  width?: number
  minWidth?: number
  type?: AdminTableSkeletonCell
  lines?: 1 | 2
  align?: 'left' | 'center' | 'right'
  fixed?: 'right'
  label?: boolean
  hoverActions?: boolean
}
