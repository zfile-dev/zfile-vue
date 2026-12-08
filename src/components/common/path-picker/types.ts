export interface PathPickerRow {
  key: string
  name: string
  type: 'FILE' | 'FOLDER'
  selected?: boolean
  path?: string
  passwordProtected?: boolean
  disabled?: boolean
  hint?: string
  badge?: string
  badgeType?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
}

export type PathPickerDirection = 'forward' | 'back'
