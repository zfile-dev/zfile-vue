import type { GalleryRowEntry, GalleryRowSize } from '~/types/gallery'

export const layoutGalleryRows = (
  entries: GalleryRowEntry[],
  width: number,
  targetHeight: number,
  gap: number,
  cardPadding = 16,
  onRow?: (length: number, height: number) => void
): Map<string, GalleryRowSize> => {
  const sizes = new Map<string, GalleryRowSize>()
  if (width <= cardPadding) return sizes
  let row: GalleryRowEntry[] = []
  let ratioTotal = 0
  const flush = (last: boolean) => {
    if (row.length === 0) return
    const available = width - (row.length - 1) * gap - row.length * cardPadding
    const height = last ? Math.min(targetHeight, available / ratioTotal) : available / ratioTotal
    onRow?.(row.length, height)
    row.forEach((item) => {
      const itemWidth = Math.floor((height * item.ratio + cardPadding) * 100) / 100
      sizes.set(item.key, { width: itemWidth, height: (itemWidth - cardPadding) / item.ratio })
    })
    row = []
    ratioTotal = 0
  }
  for (const item of entries) {
    if (!Number.isFinite(item.ratio) || item.ratio <= 0)
      throw new RangeError(`图片比例无效：${item.key}`)
    if (row.length > 0 && width - row.length * gap - (row.length + 1) * cardPadding <= 0)
      flush(true)
    row.push(item)
    ratioTotal += item.ratio
    if (ratioTotal * targetHeight + row.length * cardPadding + (row.length - 1) * gap >= width)
      flush(false)
  }
  flush(true)
  return sizes
}
