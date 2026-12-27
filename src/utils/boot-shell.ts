export const BOOT_SHELL_STORAGE_KEY = 'zfile-boot-shell'
export const BOOT_SHELL_ELEMENT_ID = 'zf-boot-shell'
export const BOOT_SHELL_VERSION = 4

const BOOT_SHELL_MAX_STORAGE_KEYS = 50
const BOOT_SHELL_FADE_MS = 160
const BOOT_SHELL_MOBILE_WIDTH = 768
const BOOT_SHELL_SKIP_SELECTOR = '.zf-bc__ghost, .zf-header-action-bar__measure, [inert]'

type BootShellAnchor = 'l' | 'r' | 'c'
type BootShellBlockKind = 's' | 'b' | 'i'

export interface BootShellBlock {
  k: BootShellBlockKind
  a: BootShellAnchor
  x: number
  y: number
  w: number
  h: number
  r: number
  src?: string
}

export interface BootShellTableMetrics {
  head: number
  row: number
  cb: number
  name: number
  time: number | null
  timeW: number
  size: number | null
  sizeW: number
}

export interface BootShellSnapshot {
  v: number
  vw: number
  dark: boolean
  keys: string[]
  layout: string
  tableSize: string
  header: number
  context: [number, number] | null
  announcement: { top: number; height: number; inset: number; radius: number } | null
  summary: [number, number]
  cardInsets: [number, number]
  tree: { width: number; top: number; blocks: BootShellBlock[] } | null
  summaryBlocks: BootShellBlock[]
  gutter: number
  table: BootShellTableMetrics | null
  footer: number
  blocks: BootShellBlock[]
  tableBlocks: BootShellBlock[]
  footerBlocks: BootShellBlock[]
}

interface SaveBootShellOptions {
  storageKeys: string[]
  layout: string
  tableSize: string
}

let removing = false

export const isBootShellVisible = () =>
  typeof document !== 'undefined' && !!document.getElementById(BOOT_SHELL_ELEMENT_ID)

export const removeBootShell = () => {
  const element = document.getElementById(BOOT_SHELL_ELEMENT_ID)
  if (!element || removing) {
    return
  }
  removing = true
  element.classList.add('is-leaving')
  window.setTimeout(() => {
    element.remove()
    removing = false
  }, BOOT_SHELL_FADE_MS)
}

const round = (value: number) => Math.round(value)

const isTransparent = (color: string) =>
  !color || color === 'transparent' || /rgba\(.*,\s*0\)$/.test(color)

const collectBlocks = (
  root: Element | null,
  top: number,
  width: number,
  left = 0,
  includeRoot = false
) => {
  const blocks: BootShellBlock[] = []
  if (!root) {
    return blocks
  }
  const viewportHeight = window.innerHeight
  const localBlock = (kind: BootShellBlockKind, rect: DOMRect, radius: number, src?: string) => {
    const center = rect.left - left + rect.width / 2
    let anchor: BootShellAnchor = 'c'
    let x = center - width / 2
    if (center < width * 0.4) {
      anchor = 'l'
      x = rect.left - left
    } else if (center > width * 0.6) {
      anchor = 'r'
      x = left + width - rect.right
    }
    const block: BootShellBlock = {
      k: kind,
      a: anchor,
      x: round(x),
      y: round(rect.top - top),
      w: round(rect.width),
      h: round(rect.height),
      r: round(radius),
    }
    if (src) {
      block.src = src
    }
    return block
  }
  const elements = root.querySelectorAll('*')
  const collect = (element: Element) => {
    if (element.closest(BOOT_SHELL_SKIP_SELECTOR)) {
      return
    }
    const parentSvg = element.parentElement?.closest('svg')
    if (parentSvg) {
      return
    }
    const rect = element.getBoundingClientRect()
    if (
      rect.width < 2 ||
      rect.height < 2 ||
      rect.right <= left ||
      rect.left >= left + width ||
      rect.bottom <= 0 ||
      rect.top >= viewportHeight
    ) {
      return
    }
    const style = getComputedStyle(element)
    if (style.visibility === 'hidden' || Number(style.opacity) === 0) {
      return
    }
    const tag = element.tagName.toLowerCase()
    if (tag === 'svg') {
      blocks.push(localBlock('s', rect, 4))
      return
    }
    if (tag === 'img') {
      const image = element as HTMLImageElement
      const src = image.complete && image.naturalWidth > 0 ? image.currentSrc : ''
      blocks.push(localBlock(src ? 'i' : 's', rect, parseFloat(style.borderRadius) || 4, src))
      return
    }
    const hasBorder =
      parseFloat(style.borderTopWidth) > 0 &&
      !isTransparent(style.borderTopColor) &&
      parseFloat(style.borderRadius) > 0
    if (hasBorder) {
      blocks.push(localBlock('b', rect, parseFloat(style.borderRadius)))
    }
    element.childNodes.forEach((node) => {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) {
        return
      }
      const range = document.createRange()
      range.selectNodeContents(node)
      const textRect = range.getBoundingClientRect()
      if (textRect.width < 2) {
        return
      }
      const fontSize = parseFloat(style.fontSize) || 14
      const barHeight = Math.max(8, round(fontSize * 0.75))
      const barTop = textRect.top + (textRect.height - barHeight) / 2
      blocks.push(localBlock('s', new DOMRect(textRect.left, barTop, textRect.width, barHeight), 4))
    })
  }
  if (includeRoot) collect(root)
  elements.forEach(collect)
  return blocks
}

const measureTable = (laneLeft: number, laneRight: number): BootShellTableMetrics | null => {
  const table = document.querySelector('#ListTable')
  const headerCells = table?.querySelectorAll<HTMLElement>('.el-table__header th')
  const firstRow = table?.querySelector('.el-table__body tr')
  if (!table || !headerCells || headerCells.length < 2 || !firstRow) {
    return null
  }
  const headerRect = table.querySelector('.el-table__header-wrapper')?.getBoundingClientRect()
  const cellOf = (className: string) =>
    Array.from(headerCells).find((cell) => cell.classList.contains(className))
  const checkbox = headerCells[0].querySelector('.el-checkbox__inner')?.getBoundingClientRect()
  const name = cellOf('zf-file-table__col-name')?.getBoundingClientRect()
  const time = cellOf('zf-file-table__col-time')?.getBoundingClientRect()
  const sizeCell = cellOf('zf-file-table__col-size')
  const sizeInner =
    table.querySelector('.el-table__body .zf-file-table__col-size .cell') ??
    sizeCell?.querySelector('.cell')
  const sizePadding = sizeInner ? parseFloat(getComputedStyle(sizeInner).paddingRight) || 0 : 0
  return {
    head: round(headerRect?.height || 41),
    row: round(firstRow.getBoundingClientRect().height || 46),
    cb: round((checkbox?.left ?? laneLeft + 16) - laneLeft),
    name: round((name?.left ?? laneLeft + 48) - laneLeft + 4),
    time: time ? round(laneRight - (time.left + 12)) : null,
    size: sizeCell
      ? round(laneRight - (sizeCell.getBoundingClientRect().right - sizePadding))
      : null,
    timeW: round(time?.width || 170),
    sizeW: round(sizeCell?.getBoundingClientRect().width || 110),
  }
}

const readStore = (): Record<string, BootShellSnapshot> => {
  try {
    const value = JSON.parse(localStorage.getItem(BOOT_SHELL_STORAGE_KEY) || '{}')
    return value && typeof value === 'object' ? value : {}
  } catch {
    return {}
  }
}

export const saveBootShellSnapshot = ({ storageKeys, layout, tableSize }: SaveBootShellOptions) => {
  const header = document.querySelector('.el-header')
  const body = document.querySelector('[data-file-surface]')
  const summary = document.querySelector('.zf-file-summary')
  const stats = document.querySelector('.zf-file-summary__stats')
  if (!header || !body || !summary || !stats || storageKeys.length === 0) {
    return
  }
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const lane = (
    body.querySelector('[class*="zf-file-index__table--"]') || body
  ).getBoundingClientRect()
  const headerRect = header.getBoundingClientRect()
  const contextRect = document.querySelector('.zf-header__context')?.getBoundingClientRect()
  const announcement = document.querySelector('.zf-file-index__announcement .zf-site-announcement')
  const announcementRect = announcement?.getBoundingClientRect()
  const summaryRect = summary.getBoundingClientRect()
  const rail = body.querySelector('.zf-tree-workspace__rail:not([inert])')
  const railRect = rail?.getBoundingClientRect()
  const summaryStyle = getComputedStyle(summary)
  const footer = document.querySelector('.el-footer')
  const footerRect = footer?.getBoundingClientRect()
  const switcher = summary.querySelector('[aria-label="文件视图"]')
  const tableHeader = document.querySelector('#ListTable .el-table__header-wrapper')
  const store = readStore()
  const storeKey = viewportWidth < BOOT_SHELL_MOBILE_WIDTH ? 'mobile' : 'pc'
  const previous = store[storeKey]?.v === BOOT_SHELL_VERSION ? store[storeKey] : undefined
  const table = measureTable(summaryRect.left, summaryRect.right)

  const snapshot: BootShellSnapshot = {
    v: BOOT_SHELL_VERSION,
    vw: viewportWidth,
    dark: document.documentElement.classList.contains('dark'),
    keys: storageKeys.slice(0, BOOT_SHELL_MAX_STORAGE_KEYS),
    layout,
    tableSize,
    header: round(headerRect.height),
    context: contextRect ? [round(contextRect.top), round(contextRect.height)] : null,
    announcement:
      announcement && announcementRect
        ? {
            top: round(announcementRect.top),
            height: round(announcementRect.height),
            inset: round(announcementRect.left - lane.left),
            radius: parseFloat(getComputedStyle(announcement).borderRadius),
          }
        : null,
    summary: [round(summaryRect.top), round(summaryRect.height)],
    cardInsets: [parseFloat(summaryStyle.paddingLeft), parseFloat(summaryStyle.paddingRight)],
    tree: railRect?.width
      ? {
          width: round(railRect.width),
          top: round(railRect.top),
          blocks: collectBlocks(rail, railRect.top, railRect.width, railRect.left),
        }
      : null,
    summaryBlocks: [
      ...collectBlocks(
        summary.querySelector('[data-open-file-tree]'),
        summaryRect.top,
        summaryRect.width,
        summaryRect.left,
        true
      ),
      ...collectBlocks(switcher, summaryRect.top, summaryRect.width, summaryRect.left),
    ],
    gutter: round(stats.getBoundingClientRect().left - summaryRect.left),
    table: table ?? previous?.table ?? null,
    footer: round(footerRect?.height || 0),
    blocks: [
      ...collectBlocks(header, 0, viewportWidth),
      ...collectBlocks(announcement, 0, viewportWidth),
    ],
    tableBlocks: tableHeader
      ? collectBlocks(
          tableHeader,
          tableHeader.getBoundingClientRect().top,
          summaryRect.width,
          summaryRect.left
        )
      : (previous?.tableBlocks ?? []),
    footerBlocks: footer
      ? collectBlocks(footer, viewportHeight - (footerRect?.height || 0), viewportWidth)
      : [],
  }

  try {
    store[storeKey] = snapshot
    localStorage.setItem(BOOT_SHELL_STORAGE_KEY, JSON.stringify(store))
  } catch {
    return
  }
}
