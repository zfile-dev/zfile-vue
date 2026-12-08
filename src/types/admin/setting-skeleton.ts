export type AdminSettingSkeletonRow = 'input' | 'switch' | 'block' | 'panel'

export interface AdminSettingSkeletonGroup {
  rows?: number | AdminSettingSkeletonRow[]
  fields?: number
  header?: boolean
  icon?: boolean
}
