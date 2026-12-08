import { nextTick, watch, type Ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { contextMenuMaxHeight, placeContextSubmenu } from '~/utils/context-menu-layout'

interface MenuPopoverOptions {
  root: Ref<HTMLElement | undefined>
  panel: Ref<HTMLElement | undefined>
  isOpen: () => boolean
  dragging: () => boolean
  close: (_focus: boolean) => void
  contextMenu?: () => boolean
  related?: (_target: Node) => boolean
}

export default function useMenuCustomizePopover(options: MenuPopoverOptions) {
  let anchor: HTMLElement | undefined
  let revision = 0
  const visible = (element: HTMLElement) =>
    element.isConnected && element.getClientRects().length > 0
  const reveal = (element: HTMLElement) => {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent)
      const bounds = element.getBoundingClientRect()
      const container = parent.getBoundingClientRect()
      if (/(auto|scroll)/.test(style.overflowY)) {
        const delta =
          bounds.top < container.top
            ? bounds.top - container.top
            : bounds.bottom > container.bottom
              ? bounds.bottom - container.bottom
              : 0
        if (delta) parent.scrollTop += delta
      }
      if (/(auto|scroll)/.test(style.overflowX)) {
        const delta =
          bounds.left < container.left
            ? bounds.left - container.left
            : bounds.right > container.right
              ? bounds.right - container.right
              : 0
        if (delta) parent.scrollLeft += delta
      }
      if (style.position === 'fixed') break
    }
  }
  const position = () => {
    const panel = options.panel.value
    if (!anchor || !panel || !options.isOpen()) return
    const bounds = anchor.getBoundingClientRect()
    if (!visible(anchor) || bounds.bottom < 0 || bounds.top > window.innerHeight) {
      if (!options.dragging()) options.close(false)
      return
    }
    const margin = 8
    const gap = 8
    if (options.contextMenu?.()) {
      const surface = anchor.closest<HTMLElement>('[data-contextmenu-preview-surface]')
      if (!surface) throw new Error('未找到菜单预览的父面板')
      const scrollElement = anchor.closest<HTMLElement>('[data-contextmenu-scroll]')
      if (!scrollElement) throw new Error('未找到菜单预览的滚动区域')
      const scrollBounds = scrollElement.getBoundingClientRect()
      if (bounds.bottom <= scrollBounds.top || bounds.top >= scrollBounds.bottom) {
        if (!options.dragging()) options.close(false)
        return
      }
      const visual = window.visualViewport
      const viewport = visual
        ? {
            left: visual.offsetLeft,
            top: visual.offsetTop,
            width: visual.width,
            height: visual.height,
          }
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
      const parent = surface.getBoundingClientRect()
      panel.style.maxHeight = contextMenuMaxHeight(viewport) + 'px'
      panel.style.width = ''
      const placement = placeContextSubmenu(parent, bounds.top, viewport, {
        width: 260,
        height: panel.offsetHeight,
      })
      panel.style.width = placement.width + 'px'
      const final = placeContextSubmenu(parent, bounds.top, viewport, {
        width: 260,
        height: panel.offsetHeight,
      })
      Object.assign(panel.style, {
        left: final.left + 'px',
        top: final.top + 'px',
        visibility: 'visible',
      })
      return
    }
    panel.style.maxHeight = ''
    panel.style.width = ''
    const width = Math.min(panel.offsetWidth, window.innerWidth - margin * 2)
    const height = Math.min(panel.scrollHeight + 2, window.innerHeight - margin * 2)
    const right = window.innerWidth - bounds.right - gap - margin
    const left = bounds.left - gap - margin
    const side = !anchor.closest('[data-drop-horizontal]') && Math.max(left, right) >= width
    let top: number
    let offsetLeft: number
    let maxHeight: number
    if (side) {
      offsetLeft = right >= width ? bounds.right + gap : bounds.left - width - gap
      top = Math.max(margin, Math.min(bounds.top, window.innerHeight - height - margin))
      maxHeight = window.innerHeight - margin * 2
    } else {
      const below = window.innerHeight - bounds.bottom - gap - margin
      const above = bounds.top - gap - margin
      const bottom = below >= height || below >= above
      maxHeight = Math.max(0, bottom ? below : above)
      top = bottom ? bounds.bottom + gap : bounds.top - Math.min(height, maxHeight) - gap
      offsetLeft = Math.max(margin, Math.min(bounds.left, window.innerWidth - width - margin))
    }
    Object.assign(panel.style, {
      left: `${offsetLeft}px`,
      top: `${top}px`,
      width: `${width}px`,
      maxHeight: `${maxHeight}px`,
      visibility: 'visible',
    })
  }
  const refresh = async () => {
    const ticket = revision
    await nextTick()
    if (ticket === revision) position()
  }
  const open = async (element: HTMLElement, focus = true) => {
    const ticket = ++revision
    anchor = element
    if (options.panel.value) options.panel.value.style.visibility = 'hidden'
    reveal(element)
    await nextTick()
    if (ticket !== revision || !options.isOpen()) return
    position()
    if (focus) {
      const first = options.panel.value?.querySelector<HTMLButtonElement>(
        '[data-menu-entry] button'
      )
      ;(first ?? options.panel.value)?.focus({ preventScroll: true })
    }
  }
  const dismiss = async (focus: boolean) => {
    revision++
    const previous = anchor
    anchor = undefined
    if (options.panel.value) options.panel.value.style.visibility = 'hidden'
    await nextTick()
    if (focus && previous && visible(previous)) previous.focus({ preventScroll: true })
  }
  const outside = (event: Event) => {
    if (!options.isOpen() || options.dragging() || !(event.target instanceof Node)) return
    if (options.related?.(event.target)) return
    if (!options.panel.value?.contains(event.target) && !anchor?.contains(event.target))
      options.close(false)
  }
  useEventListener(document, 'pointerdown', outside, { capture: true })
  useEventListener(document, 'focusin', outside)
  useEventListener(
    document,
    'scroll',
    (event) => {
      if (event.target instanceof Node && options.panel.value?.contains(event.target)) return
      void refresh()
    },
    { capture: true }
  )
  useEventListener(window, 'resize', () => void refresh())
  useEventListener(window.visualViewport, 'resize', () => void refresh())
  useEventListener(window.visualViewport, 'scroll', () => void refresh())
  watch(options.panel, () => void refresh())
  return { open, refresh, dismiss, hasAnchor: () => Boolean(anchor && visible(anchor)) }
}
