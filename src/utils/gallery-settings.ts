import type { GalleryPreviewSettings, SettingGallery } from '~/types/gallery'

export const galleryPreviewDefaults: GalleryPreviewSettings = {
  imageConcurrency: 5,
  layout: 'masonry',
  targetRowHeight: 200,
  gridRatio: 'landscape',
  syncSpacing: false,
  showSize: true,
  settingsOpen: false,
  frameWidth: 7,
  contentPadding: 0,
}

export const galleryLayoutOptions = [
  { value: 'masonry', label: '瀑布流', description: '保留原图比例，按列排列。' },
  { value: 'rows', label: '等高排列', description: '同一行等高，图片宽度随比例变化。' },
  { value: 'grid', label: '整齐网格', description: '统一缩略图比例，超出部分居中裁切。' },
] as const

export const galleryInfoOptions = [
  { value: 'bottom', label: '图片下方' },
  { value: 'hover', label: '悬停显示' },
  { value: 'hidden', label: '不显示' },
] as const

export const galleryGridRatios = { square: 1, landscape: 4 / 3, portrait: 3 / 4 }

export const updateGallerySpacing = (
  gallery: SettingGallery,
  axis: 'columnSpacing' | 'rowSpacing',
  value: number
) => {
  gallery[axis] = value
  if (gallery.syncSpacing) {
    gallery.columnSpacing = value
    gallery.rowSpacing = value
  }
}
