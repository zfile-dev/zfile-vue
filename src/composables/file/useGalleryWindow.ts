import { computed, nextTick, ref } from 'vue'
import type { FileListItem } from '~/stores/file-data'
import type { GalleryRowSize, SettingGallery } from '~/types/gallery'
import { layoutGalleryRows } from '~/utils/gallery-layout'
import { galleryGridRatios } from '~/utils/gallery-settings'
import { useFileViewport, windowRange, WINDOW_THRESHOLD } from './useFileViewport'

interface Section {
  key: string
  label: string
  items: FileListItem[]
  collapsed: boolean
}

interface Options {
  source: () => object
  sections: () => Section[]
  grouped: () => boolean
  settings: () => SettingGallery
  width: () => number
  caption: () => number
  padding: () => number
  masonryHeight: (file: FileListItem) => number
  ratio: (file: FileListItem) => number
  pinned: Map<string, number>
}

type Column = { files: FileListItem[]; offsets: number[] }
const headerHeight = 36

function layoutSection(
  items: FileListItem[],
  options: Options,
  sizes: Map<string, GalleryRowSize>
) {
  const { layout, column, columnSpacing, rowSpacing, gridRatio, targetRowHeight } =
    options.settings()
  const width = options.width()
  const inset = options.padding()
  const caption = options.caption()
  const count = Math.max(1, column)
  if (layout === 'masonry') {
    const columns: Column[] = Array.from({ length: count }, () => ({ files: [], offsets: [0] }))
    const heights = new Array<number>(count).fill(0)
    for (const file of items) {
      const pinned = options.pinned.get(file.name)
      const index =
        pinned !== undefined && pinned < count ? pinned : heights.indexOf(Math.min(...heights))
      const target = columns[index]
      target.files.push(file)
      heights[index] += options.masonryHeight(file)
      target.offsets.push(heights[index])
    }
    return { columns, height: Math.max(...heights) }
  }

  const offsets: number[] = []
  let y = 0
  if (layout === 'grid') {
    const cell = width ? Math.max(1, (width - columnSpacing * (count - 1)) / count - inset) : 150
    const stride = cell / galleryGridRatios[gridRatio] + inset + caption + rowSpacing
    for (let i = 0; i < items.length; i++) offsets.push(Math.floor(i / count) * stride)
    y = Math.ceil(items.length / count) * stride
  } else {
    const entries = items.map((file) => ({ key: file.name, ratio: options.ratio(file) }))
    const measured = layoutGalleryRows(
      entries,
      width,
      targetRowHeight,
      columnSpacing,
      inset,
      (length, height) => {
        for (let i = 0; i < length; i++) offsets.push(y)
        y += height + inset + caption + rowSpacing
      }
    )
    for (const [name, size] of measured) sizes.set(name, size)
    if (!measured.size) {
      for (const _ of items) {
        offsets.push(y)
        y += targetRowHeight + inset + caption + rowSpacing
      }
    }
  }
  offsets.push(y)
  return { columns: [{ files: items, offsets }], height: Math.max(0, y - rowSpacing) }
}

export function useGalleryWindow(options: Options) {
  const gridRoot = ref<HTMLElement | null>(null)
  const viewport = useFileViewport(gridRoot, { view: 'gallery', source: options.source })
  const layout = computed(() => {
    const sizes = new Map<string, GalleryRowSize>()
    let y = 0
    let count = 0
    const sections = options.sections().map((section) => {
      count += section.items.length
      const start = y
      if (options.grouped()) y += headerHeight
      const top = y
      const { columns, height } = layoutSection(
        section.collapsed ? [] : section.items,
        options,
        sizes
      )
      y += height
      return { section, start, top, columns, end: y }
    })
    return { sections, sizes, height: y, virtual: count > WINDOW_THRESHOLD }
  })
  const visible = computed(() => {
    const { sections, height, virtual } = layout.value
    const { top, bottom } = viewport.range.value
    const groups = sections.filter(
      (group) => !virtual || (group.end >= top && group.start <= bottom)
    )
    const before = groups[0]?.start ?? (top >= height ? height : 0)
    const after = height - (groups.at(-1)?.end ?? before)
    return {
      style: { paddingTop: before + 'px', paddingBottom: after + 'px' },
      groups: groups.map((group) => {
        const columns = group.columns.map(({ files, offsets }) => {
          const range = virtual
            ? windowRange(offsets, { top: top - group.top, bottom: bottom - group.top })
            : null
          const style = range
            ? { paddingTop: range.before + 'px', paddingBottom: range.after + 'px' }
            : undefined
          return { style, items: range ? files.slice(range.start, range.end) : files }
        })
        return { ...group.section, columns }
      }),
    }
  })
  async function reveal(name: string) {
    await nextTick()
    if (!layout.value.virtual) return
    for (const group of layout.value.sections) {
      for (const column of group.columns) {
        const index = column.files.findIndex((item) => item.name === name)
        if (index >= 0) {
          viewport.reveal(group.top + column.offsets[index])
          return
        }
      }
    }
  }
  return { gridRoot, visible, rowSizes: computed(() => layout.value.sizes), reveal }
}
