import type { Component } from 'vue'

export interface AdminSidebarMenuItemData {
  id: number | string
  order?: number
  name: string
  href: string
  activePaths?: string[]
  icon?: Component
  pro?: boolean
  proTier?: 'pro' | 'max'
  allowUnauthorized?: boolean
  locked?: boolean
  badgeMode?: 'pro' | 'license'
  badgeText?: string
  badgeTone?: 'warning' | 'danger'
  keywords?: string[]
  warning?: boolean
  warningTooltip?: string
  onClick?: (event: MouseEvent) => void
}

export interface AdminSidebarMenuGroupData {
  title: string
  order?: number
  hideTitle?: boolean
  divided?: boolean
  items: AdminSidebarMenuItemData[]
}

export interface AdminMenuContribution {
  group: string
  groupOrder?: number
  hideTitle?: boolean
  divided?: boolean
  before?: string
  after?: string
  items: () => AdminSidebarMenuItemData[]
}
