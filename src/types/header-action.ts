import type { Component } from 'vue'
import type { ActionCatalogItem, MenuCustomConfig, MenuPartition } from '~/types/action-bar'

export type HeaderActionPresentation = 'icon' | 'button'

export type HeaderLayout = 'dual' | 'single'

export interface HeaderActionConfig extends MenuCustomConfig {
  presentations?: Record<string, HeaderActionPresentation>
}

export interface HeaderActionPartition extends MenuPartition {
  presentations: Record<string, HeaderActionPresentation>
}

export interface HeaderActionCatalogItem extends ActionCatalogItem {
  presentation: HeaderActionPresentation
}

export interface HeaderAction {
  key: string
  label: string
  icon: Component
  group: string
  order: number
  visible?: boolean
  onClick: () => void
  presentation?: HeaderActionPresentation
  active?: boolean
  badge?: number
  tooltip?: string
}

export type HeaderActionZone = 'primary' | 'more' | 'hidden'
