import type { FileAction } from '~/composables/file/useFileActions.types'
import type {
  ContextMenuAction,
  ContextMenuBounds,
  ContextMenuBranch,
  ContextMenuPosition,
  ContextMenuSize,
  ContextMenuViewport,
} from '~/types/context-menu'

export const contextMenuMaxHeight = (viewport: ContextMenuViewport): number =>
  Math.min(640, viewport.height - 16)

export const placeContextMenu = (
  point: ContextMenuPosition,
  viewport: ContextMenuViewport,
  panel: ContextMenuSize
): ContextMenuPosition => ({
  left: Math.max(
    viewport.left + 8,
    Math.min(point.left, viewport.left + viewport.width - panel.width - 8)
  ),
  top: Math.max(
    viewport.top + 8,
    Math.min(point.top, viewport.top + viewport.height - panel.height - 8)
  ),
})

export const placeContextSubmenu = (
  parent: ContextMenuBounds,
  anchorTop: number,
  viewport: ContextMenuViewport,
  panel: ContextMenuSize
) => {
  const gap = 4
  const rightSpace = viewport.left + viewport.width - 8 - parent.left - parent.width - gap
  const leftSpace = parent.left - gap - viewport.left - 8
  const side =
    rightSpace >= panel.width || (leftSpace < panel.width && rightSpace >= leftSpace)
      ? 'right'
      : 'left'
  const width = Math.min(panel.width, side === 'right' ? rightSpace : leftSpace)
  if (width <= 0) throw new Error('当前可视区域无法容纳侧向子菜单')
  return {
    ...placeContextMenu(
      {
        left: side === 'right' ? parent.left + parent.width + gap : parent.left - width - gap,
        top: anchorTop - 4,
      },
      viewport,
      { width, height: panel.height }
    ),
    width,
    side,
  }
}

export const toContextMenuAction = (action: FileAction): ContextMenuAction => {
  const base = {
    key: action.key,
    label: action.label,
    icon: action.icon,
    shortcut: action.shortcut,
    disabled: action.disabled,
    disabledReason: action.disabledReason,
    isActive: action.isActive,
  }
  return action.subMenu
    ? { ...base, children: action.subItems.map((item) => ({ ...item })) }
    : { ...base, handler: action.handler }
}

export const resolveContextMenuBranches = (
  actions: ContextMenuAction[],
  path: string[]
): ContextMenuBranch[] => {
  const branches: ContextMenuBranch[] = []
  let items = actions
  for (const key of path) {
    const action = items.find((item) => item.key === key)
    if (!action?.children || action.disabled) break
    branches.push(action)
    items = action.children
  }
  return branches
}
