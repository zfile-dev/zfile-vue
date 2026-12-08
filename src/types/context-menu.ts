import type { Component } from 'vue'

export interface ContextMenuPosition {
  left: number
  top: number
}

export interface ContextMenuViewport extends ContextMenuPosition {
  width: number
  height: number
}

export interface ContextMenuSize {
  width: number
  height: number
}

export interface ContextMenuBounds extends ContextMenuPosition, ContextMenuSize {}

interface ContextMenuActionBase {
  key: string
  label: string
  icon?: Component
  shortcut?: string
  disabled?: boolean
  disabledReason?: string
  isActive?: boolean
}

export interface ContextMenuLeaf extends ContextMenuActionBase {
  handler: () => void
  children?: never
}

export interface ContextMenuBranch extends ContextMenuActionBase {
  children: ContextMenuAction[]
  handler?: never
}

export type ContextMenuAction = ContextMenuLeaf | ContextMenuBranch

export interface ContextMenuPanelInstance {
  element?: HTMLElement
  scrollElement?: HTMLElement
}
