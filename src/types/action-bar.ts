import type { Component } from 'vue'

export interface MenuPrimaryGroup {
  /** 分组 id；默认配置使用内置 group，用户保存后可为合成 id */
  id: string
  keys: string[]
  hidden?: boolean
}

export interface MenuCustomConfig {
  enabled: boolean
  primaryGroups: MenuPrimaryGroup[]
  more: string[]
  hidden: string[]
  subOrders?: Record<string, string[]>
  moreOrder?: string[]
  /** @deprecated 兼容读取旧布局。新布局使用 primaryGroups，保存时将 primary 置空。 */
  primary?: string[]
}

export type ContextMenuCustomConfig = MenuCustomConfig

export type ActionBarCustomConfig = MenuCustomConfig

export type MenuSelectionScene =
  | 'singleFile'
  | 'multipleFiles'
  | 'singleFolder'
  | 'multipleFolders'
  | 'mixed'

export interface ActionCatalogItem {
  key: string
  label: string
  icon?: Component
  scope: 'file' | 'global'
  group: string
  order: number
  /** 一级项省略 parentKey，提升后的子项保留原父项的 key。 */
  parentKey?: string
  /** 为 true 时必须留在主栏。 */
  noCollapse?: boolean
}

export interface FileActionCatalogItem extends ActionCatalogItem {
  shortLabel?: string
  desc?: string
  shortcut?: string
  selectionScenes: MenuSelectionScene[]
  proLocked: boolean
}

export interface MenuZoneOption {
  value: string
  label: string
}

export interface MenuPartition {
  primaryGroups: MenuPrimaryGroup[]
  more: string[]
  hidden: string[]
  subOrders?: Record<string, string[]>
  moreOrder?: string[]
}

export type MenuEditorZone = 'primary' | 'more' | 'hidden' | 'nested'

export interface MenuEditorEntry {
  key: string
  zone: MenuEditorZone
  separator?: boolean
  parentKey?: string
  moreOrder?: number
}
