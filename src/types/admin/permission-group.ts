export interface PermissionGroupItem {
  value: string
  name: string
  pro?: boolean
  requires?: string[]
  [key: string]: unknown
}

export interface PermissionGroup {
  category: string
  label: string
  permissions: PermissionGroupItem[]
  [key: string]: unknown
}
