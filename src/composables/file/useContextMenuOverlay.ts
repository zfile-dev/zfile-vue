import {
  computed,
  nextTick,
  onBeforeUnmount,
  ref,
  shallowReactive,
  watch,
  type CSSProperties,
  type Ref,
} from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import {
  registerDialogBackClose,
  useDialogBackClose,
} from '~/components/common/dialog/useDialogBackClose'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { isMobile } from '~/utils/models/window'
import {
  contextMenuMaxHeight,
  placeContextMenu,
  placeContextSubmenu,
  resolveContextMenuBranches,
} from '~/utils/context-menu-layout'
import type {
  ContextMenuAction,
  ContextMenuPanelInstance,
  ContextMenuPosition,
  ContextMenuViewport,
} from '~/types/context-menu'

export default function useContextMenuOverlay(
  actions: Ref<ContextMenuAction[]>,
  onHide: () => void,
  expandRoot: () => boolean
) {
  const visible = ref(false)
  const path = ref<string[]>([])
  const branches = computed(() => resolveContextMenuBranches(actions.value, path.value))
  const panels = shallowReactive(new Map<number, ContextMenuPanelInstance>())
  const positions = ref<Record<number, ContextMenuPosition & { width?: number }>>({})
  const maxHeight = ref(640)
  const availableHeight = ref(640)
  const maxWidth = ref(300)
  const scrolls = new Map<number, number>()
  const mobileBackEntries: Array<() => void> = []
  let pointer: ContextMenuPosition = { left: 0, top: 0 }
  let returnFocus: HTMLElement | null = null
  let revision = 0

  const getPanel = (depth: number) => {
    const panel = panels.get(depth)
    if (!panel?.element || !panel.scrollElement) throw new Error('菜单面板尚未挂载：' + depth)
    return { element: panel.element, scrollElement: panel.scrollElement }
  }
  const setPanel = (depth: number, instance: unknown) => {
    if (instance) panels.set(depth, instance as ContextMenuPanelInstance)
    else panels.delete(depth)
  }
  const panelStyle = (depth: number): CSSProperties => {
    const position = positions.value[depth]
    return {
      position: 'fixed',
      left: position ? position.left + 'px' : '0px',
      top: position ? position.top + 'px' : '0px',
      maxWidth: (position?.width === undefined ? maxWidth.value : position.width) + 'px',
      maxHeight: (depth === 0 && expandRoot() ? availableHeight.value : maxHeight.value) + 'px',
      visibility: position ? 'visible' : 'hidden',
    }
  }
  const viewport = (): ContextMenuViewport => {
    const visual = window.visualViewport
    return visual
      ? {
          left: visual.offsetLeft,
          top: visual.offsetTop,
          width: visual.width,
          height: visual.height,
        }
      : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
  }
  const actionElement = (depth: number, key: string) =>
    getPanel(depth).element.querySelector<HTMLButtonElement>(
      '[data-contextmenu-action="' + CSS.escape(key) + '"]'
    )
  const positionPanels = async (usePointer = false) => {
    const ticket = ++revision
    await nextTick()
    if (!visible.value || ticket !== revision) return
    const available = viewport()
    maxHeight.value = contextMenuMaxHeight(available)
    availableHeight.value = available.height - 16
    maxWidth.value = available.width - 16
    await nextTick()
    if (!visible.value || ticket !== revision) return
    const root = getPanel(0).element
    positions.value[0] = placeContextMenu(
      usePointer || !positions.value[0] ? pointer : positions.value[0],
      available,
      {
        width: root.offsetWidth,
        height: root.offsetHeight,
      }
    )
    await nextTick()
    if (!visible.value || isMobile.value || ticket !== revision) return
    for (const [index, branch] of branches.value.entries()) {
      const parent = getPanel(index).element
      const child = getPanel(index + 1).element
      const anchor = actionElement(index, branch.key)
      if (!anchor) throw new Error('未找到子菜单父项：' + branch.key)
      const parentBounds = {
        ...positions.value[index],
        width: parent.offsetWidth,
        height: parent.offsetHeight,
      }
      const anchorTop = anchor.getBoundingClientRect().top
      const placement = placeContextSubmenu(parentBounds, anchorTop, available, {
        width: 260,
        height: child.offsetHeight,
      })
      positions.value[index + 1] = placement
      await nextTick()
      if (!visible.value || isMobile.value || ticket !== revision) return
      positions.value[index + 1] = placeContextSubmenu(parentBounds, anchorTop, available, {
        width: 260,
        height: child.offsetHeight,
      })
      await nextTick()
      if (!visible.value || isMobile.value || ticket !== revision) return
    }
  }
  const hide = (restoreFocus = true) => {
    if (!visible.value) return
    revision++
    visible.value = false
    path.value = []
    positions.value = {}
    if (restoreFocus) void nextTick(() => returnFocus?.focus({ preventScroll: true }))
  }
  const show = (point: ContextMenuPosition) => {
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    pointer = point
    path.value = []
    scrolls.clear()
    scrolls.set(0, 0)
    positions.value = {}
    visible.value = true
    void positionPanels(true).then(() => {
      if (visible.value) getPanel(0).element.focus({ preventScroll: true })
    })
  }
  const select = async (action: ContextMenuAction, depth: number, focus = true) => {
    if (action.disabled) return
    if (!action.children) {
      hide(false)
      action.handler()
      return
    }
    const panel = getPanel(isMobile.value ? 0 : depth)
    scrolls.set(depth, panel.scrollElement.scrollTop)
    path.value = [...path.value.slice(0, depth), action.key]
    await nextTick()
    if (!visible.value || path.value[depth] !== action.key) return
    const targetDepth = isMobile.value ? 0 : depth + 1
    getPanel(targetDepth).scrollElement.scrollTop = 0
    await positionPanels()
    if (visible.value && path.value[depth] === action.key && focus)
      getPanel(targetDepth)
        .element.querySelector<HTMLButtonElement>('[data-contextmenu-action]:not(:disabled)')
        ?.focus({ preventScroll: true })
  }
  const hover = (action: ContextMenuAction, depth: number, event: PointerEvent) => {
    if (isMobile.value || event.pointerType !== 'mouse') return
    if (action.children && !action.disabled) {
      if (path.value[depth] !== action.key) void select(action, depth, false)
    } else if (path.value.length > depth) path.value = path.value.slice(0, depth)
  }
  const back = async (depth = path.value.length - 1) => {
    if (!path.value.length) {
      hide()
      return
    }
    const key = path.value[depth]
    const scroll = scrolls.get(depth)
    path.value = path.value.slice(0, depth)
    await nextTick()
    if (!visible.value) return
    const panelDepth = isMobile.value ? 0 : depth
    if (scroll !== undefined) getPanel(panelDepth).scrollElement.scrollTop = scroll
    await positionPanels()
    if (visible.value) actionElement(panelDepth, key)?.focus({ preventScroll: true })
  }
  const onScroll = (depth: number) => {
    if (!visible.value) return
    const panel = getPanel(depth)
    scrolls.set(isMobile.value ? path.value.length : depth, panel.scrollElement.scrollTop)
    if (isMobile.value || !branches.value[depth]) return
    const anchor = actionElement(depth, branches.value[depth].key)
    if (!anchor) return
    const bounds = panel.scrollElement.getBoundingClientRect()
    const item = anchor.getBoundingClientRect()
    if (item.bottom <= bounds.top || item.top >= bounds.bottom)
      path.value = path.value.slice(0, depth)
    else void positionPanels()
  }
  const keydown = (event: KeyboardEvent) => {
    const target = event.target
    if (!(target instanceof HTMLElement)) return
    const container = target.closest<HTMLElement>('[data-contextmenu-depth]')
    if (!container) return
    const depth = Number(container.dataset.contextmenuDepth)
    const rows = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[data-contextmenu-action]:not(:disabled)')
    )
    const current = rows.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowRight') {
      const items = depth === 0 ? actions.value : branches.value[depth - 1].children
      const action = items.find((item) => item.key === target.dataset.contextmenuAction)
      if (action?.children) {
        event.preventDefault()
        void select(action, depth)
      }
    } else if (event.key === 'ArrowLeft' && path.value.length) {
      if (depth === 0) return
      event.preventDefault()
      void back(depth - 1)
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && rows.length) {
      event.preventDefault()
      const index =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? rows.length - 1
            : event.key === 'ArrowDown'
              ? (current + 1) % rows.length
              : current < 0
                ? rows.length - 1
                : (current - 1 + rows.length) % rows.length
      rows[index].focus({ preventScroll: true })
      rows[index].scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Tab') {
      const elements = Array.from(panels.values()).flatMap((panel) =>
        Array.from(
          panel.element?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []
        )
      )
      const first = elements[0]
      const last = elements.at(-1)
      if (
        target === container ||
        (event.shiftKey && target === first) ||
        (!event.shiftKey && target === last)
      ) {
        event.preventDefault()
        if (event.shiftKey) last?.focus({ preventScroll: true })
        else first?.focus({ preventScroll: true })
      }
    } else if (event.key === 'F2' || event.key === 'Delete') {
      if (isMobile.value && path.value.length) return
      const action = actions.value.find(
        (item) => item.key === (event.key === 'F2' ? 'rename' : 'delete')
      )
      if (action) {
        event.preventDefault()
        void select(action, 0)
      }
    }
  }

  useModalLayerRegistration(visible, { source: 'file-context-menu', onEscape: () => void back() })
  useDialogBackClose({ visible: () => visible.value && isMobile.value, close: () => hide() })
  watch(
    () => (visible.value && isMobile.value ? path.value.length : 0),
    (depth) => {
      while (mobileBackEntries.length > depth) mobileBackEntries.pop()!()
      while (mobileBackEntries.length < depth)
        mobileBackEntries.push(registerDialogBackClose(() => void back()))
    },
    { flush: 'sync' }
  )
  watch(
    visible,
    (value) => {
      if (!value) onHide()
    },
    { flush: 'sync' }
  )
  watch(branches, (value) => {
    if (value.length < path.value.length) path.value = path.value.slice(0, value.length)
    if (visible.value) void positionPanels()
  })
  watch(isMobile, async () => {
    if (!visible.value) return
    await nextTick()
    getPanel(0).scrollElement.scrollTop = isMobile.value ? 0 : scrolls.get(0)!
    await positionPanels()
    if (visible.value) getPanel(0).element.focus({ preventScroll: true })
  })
  useResizeObserver(
    computed(() => Array.from(panels.values()).map((panel) => panel.element)),
    () => {
      if (visible.value) void positionPanels()
    }
  )
  useEventListener(window, 'resize', () => {
    if (visible.value) void positionPanels()
  })
  useEventListener(window.visualViewport, 'resize', () => {
    if (visible.value) void positionPanels()
  })
  useEventListener(window.visualViewport, 'scroll', () => {
    if (visible.value) void positionPanels()
  })
  useEventListener(window, 'blur', () => hide(false))
  onBeforeUnmount(() => {
    hide(false)
    while (mobileBackEntries.length) mobileBackEntries.pop()!()
  })
  return {
    visible,
    path,
    branches,
    setPanel,
    panelStyle,
    show,
    hide,
    select,
    hover,
    back,
    keydown,
    onScroll,
  }
}
