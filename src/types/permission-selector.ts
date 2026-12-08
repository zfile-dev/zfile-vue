export interface PermissionSelectorItem {
  value: string
  name: string
  tips?: string
  pro?: boolean
  requires?: string[]
}

export interface PermissionSelectorGroup {
  category: string
  label: string
  permissions: PermissionSelectorItem[]
}

export interface PermissionNoticeLink {
  text: string
  href: string
}

export interface PermissionNotice {
  label: string
  tip: string
  links?: PermissionNoticeLink[]
}
