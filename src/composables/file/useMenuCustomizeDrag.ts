import { nextTick, onScopeDispose, ref, type Ref } from 'vue'
import { useEventListener, useTimeoutFn } from '@vueuse/core'
import type { MenuEditorZone } from '~/types/action-bar'

interface MenuDragOptions {
  root: Ref<HTMLElement | undefined>
  overlay: Ref<HTMLElement | undefined>
  preview: Ref<HTMLElement | undefined>
  image: Ref<HTMLCanvasElement | undefined>
  marker: Ref<HTMLElement | undefined>
  label: (_key: string) => string
  accepts: (_key: string, _zone: MenuEditorZone, _parent?: string, _before?: string) => boolean
  move: (_key: string, _zone: MenuEditorZone, _before: string) => string
  hover: (_element: HTMLElement) => void
}

export default function useMenuCustomizeDrag(options: MenuDragOptions) {
  const draggedKey = ref('')
  let area: HTMLElement | undefined
  let before = ''
  let pointer: { id: number; key: string; x: number; y: number; target: HTMLElement } | undefined
  let suppressClick = false
  let dragPosition: { x: number; y: number } | undefined
  let scrollFrame = 0
  const { start: clearClick } = useTimeoutFn(() => (suppressClick = false), 0, { immediate: false })
  const visible = (element: HTMLElement) => element.getClientRects().length > 0
  const roots = () =>
    [options.root.value, options.overlay.value].filter(
      (root): root is HTMLElement => root instanceof HTMLElement
    )
  const contains = (element: Node) => roots().some((root) => root.contains(element))
  const positionPreview = (clientX: number, clientY: number) => {
    const preview = options.preview.value
    if (!preview) return
    const left = Math.max(8, Math.min(clientX + 16, window.innerWidth - preview.offsetWidth - 8))
    const top =
      clientY > preview.offsetHeight + 20 ? clientY - preview.offsetHeight - 12 : clientY + 20
    preview.style.transform = `translate(${left}px, ${Math.min(top, window.innerHeight - preview.offsetHeight - 8)}px)`
  }
  const clearDrop = () => {
    area?.removeAttribute('data-drop-active')
    area = undefined
    before = ''
    if (options.marker.value) options.marker.value.style.visibility = 'hidden'
  }
  const end = () => {
    window.cancelAnimationFrame(scrollFrame)
    scrollFrame = 0
    dragPosition = undefined
    draggedKey.value = ''
    if (options.preview.value) options.preview.value.style.visibility = 'hidden'
    if (pointer?.target.hasPointerCapture(pointer.id))
      pointer.target.releasePointerCapture(pointer.id)
    pointer = undefined
    clearDrop()
  }
  const begin = (key: string, clientX: number, clientY: number) => {
    const preview = options.preview.value
    if (!preview) throw new Error('菜单拖拽标签尚未挂载')
    draggedKey.value = key
    trackPosition(clientX, clientY)
    preview.textContent = options.label(key)
    positionPreview(clientX, clientY)
    preview.style.visibility = 'visible'
  }
  const start = (key: string, event: DragEvent) => {
    const image = options.image.value
    if (!image) throw new Error('菜单拖拽图像尚未挂载')
    begin(key, event.clientX, event.clientY)
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', key)
      event.dataTransfer.setDragImage(image, 0, 0)
    }
  }
  const locate = (target: Element | null, clientX: number, clientY: number) => {
    clearDrop()
    if (!target || !contains(target)) return
    const hovered = target.closest<HTMLElement>(
      '[data-menu-entry], [data-more-trigger], [data-menu-zone], [data-contextmenu-back]'
    )
    if (hovered) options.hover(hovered)
    const container = target.closest<HTMLElement>('[data-menu-zone]')
    const zone = container?.dataset.menuZone as MenuEditorZone | undefined
    if (!container || !zone) return
    const horizontal = container.hasAttribute('data-drop-horizontal')
    const rows = Array.from(container.children).filter(
      (node): node is HTMLElement =>
        node instanceof HTMLElement &&
        node.hasAttribute('data-menu-entry') &&
        node.dataset.menuEntry !== draggedKey.value &&
        visible(node)
    )
    const next = rows.find((node) => {
      const bounds = node.getBoundingClientRect()
      if (container.hasAttribute('data-drop-wrapped'))
        return (
          clientY < bounds.top ||
          (clientY <= bounds.bottom && clientX < bounds.left + bounds.width / 2)
        )
      return horizontal
        ? clientX < bounds.left + bounds.width / 2
        : clientY < bounds.top + bounds.height / 2
    })
    const nextKey = next?.dataset.menuEntry ?? ''
    if (!options.accepts(draggedKey.value, zone, container.dataset.menuParent, nextKey)) return
    before = nextKey
    area = container
    area.setAttribute('data-drop-active', '')
    const bounds = (next ?? rows.at(-1) ?? container).getBoundingClientRect()
    const marker = options.marker.value
    if (!marker) return
    Object.assign(
      marker.style,
      horizontal
        ? {
            left: `${next || !rows.length ? bounds.left - 2 : bounds.right + 2}px`,
            top: `${bounds.top + 4}px`,
            width: '3px',
            height: `${Math.max(24, bounds.height - 8)}px`,
          }
        : {
            left: `${bounds.left + 4}px`,
            top: `${next || !rows.length ? bounds.top - 2 : bounds.bottom + 2}px`,
            width: `${Math.max(24, bounds.width - 8)}px`,
            height: '3px',
          }
    )
    marker.style.visibility = 'visible'
  }
  const autoScroll = () => {
    scrollFrame = 0
    if (!draggedKey.value || !dragPosition) return
    const { x: clientX, y: clientY } = dragPosition
    const target = document.elementFromPoint(clientX, clientY)
    if (!target || !contains(target)) return
    const scrollElement = target.closest<HTMLElement>('[data-contextmenu-scroll]')
    if (!scrollElement) return
    const bounds = scrollElement.getBoundingClientRect()
    const edge = Math.min(32, bounds.height / 3)
    const direction = clientY < bounds.top + edge ? -1 : clientY > bounds.bottom - edge ? 1 : 0
    if (!direction) return
    const previous = scrollElement.scrollTop
    scrollElement.scrollTop += direction * 8
    if (scrollElement.scrollTop === previous) return
    locate(document.elementFromPoint(clientX, clientY), clientX, clientY)
    scrollFrame = window.requestAnimationFrame(autoScroll)
  }
  const trackPosition = (clientX: number, clientY: number) => {
    dragPosition = { x: clientX, y: clientY }
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(autoScroll)
  }
  const targets = () =>
    roots()
      .flatMap((root) => Array.from(root.querySelectorAll<HTMLElement>('[data-menu-entry]')))
      .filter(visible)
  const drop = async () => {
    const zone = area?.dataset.menuZone as MenuEditorZone | undefined
    if (!zone || !draggedKey.value) {
      end()
      return
    }
    const previous = new Map(targets().map((node) => [node, node.getBoundingClientRect()]))
    options.move(draggedKey.value, zone, before)
    end()
    await nextTick()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (const node of targets()) {
      const from = previous.get(node)
      if (!from) continue
      const to = node.getBoundingClientRect()
      const deltaX = from.left - to.left
      const deltaY = from.top - to.top
      if ((deltaX || deltaY) && Math.abs(deltaX) < 500 && Math.abs(deltaY) < 200)
        node.animate(
          [{ transform: `translate(${deltaX}px, ${deltaY}px)` }, { transform: 'none' }],
          { duration: 140, easing: 'cubic-bezier(.2,.8,.2,1)' }
        )
    }
  }
  useEventListener(
    document,
    'dragover',
    (event) => {
      if (!draggedKey.value) return
      trackPosition(event.clientX, event.clientY)
      positionPreview(event.clientX, event.clientY)
      locate(event.target instanceof Element ? event.target : null, event.clientX, event.clientY)
      if (area) {
        event.preventDefault()
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
      }
    },
    { capture: true }
  )
  useEventListener(
    document,
    'drop',
    (event) => {
      if (!draggedKey.value) return
      locate(event.target instanceof Element ? event.target : null, event.clientX, event.clientY)
      if (area) event.preventDefault()
      void drop()
    },
    { capture: true }
  )
  useEventListener(document, 'dragend', end)
  useEventListener(document, 'pointerdown', (event) => {
    if (!(event.target instanceof Element) || !contains(event.target)) return
    if (event.pointerType === 'mouse' || event.button !== 0) return
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-menu-drag-handle]')
        : null
    const entry = target?.closest<HTMLElement>('[data-menu-entry]')
    if (!target || !entry?.dataset.menuEntry) return
    target.setPointerCapture(event.pointerId)
    pointer = {
      id: event.pointerId,
      key: entry.dataset.menuEntry,
      x: event.clientX,
      y: event.clientY,
      target,
    }
  })
  useEventListener(
    document,
    'pointermove',
    (event) => {
      if (!pointer || event.pointerId !== pointer.id) return
      if (!draggedKey.value && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 6)
        return
      if (!draggedKey.value) begin(pointer.key, event.clientX, event.clientY)
      event.preventDefault()
      suppressClick = true
      trackPosition(event.clientX, event.clientY)
      positionPreview(event.clientX, event.clientY)
      const target = document.elementFromPoint(event.clientX, event.clientY)
      locate(target, event.clientX, event.clientY)
    },
    { passive: false }
  )
  useEventListener(document, 'pointerup', (event) => {
    if (!pointer || event.pointerId !== pointer.id) return
    if (draggedKey.value) void drop()
    else end()
    clearClick()
  })
  useEventListener(document, 'pointercancel', (event) => {
    if (pointer?.id === event.pointerId) end()
  })
  useEventListener(
    document,
    'click',
    (event) => {
      if (!suppressClick || !(event.target instanceof Node) || !contains(event.target)) return
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    { capture: true }
  )
  useEventListener(window, 'blur', end)
  onScopeDispose(end)
  return { draggedKey, start, end }
}
