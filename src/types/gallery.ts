export type GalleryLayout = 'masonry' | 'rows' | 'grid'
export type GalleryGridRatio = 'square' | 'landscape' | 'portrait'
export type GalleryInfoDisplay = 'bottom' | 'hover' | 'hidden'

export interface GalleryPreviewSettings {
  imageConcurrency: number
  layout: GalleryLayout
  targetRowHeight: number
  gridRatio: GalleryGridRatio
  syncSpacing: boolean
  showSize: boolean
  settingsOpen: boolean
  frameWidth: number
  contentPadding: number
}

export interface SettingGallery extends GalleryPreviewSettings {
  mobileColumn: number
  column: number
  columnSpacing: number
  rowSpacing: number
  showInfo: boolean
  showInfoMode: string
  roundedBorder: boolean
  showBackTop: boolean
  showNonImageFile: boolean
  cropLongImage: boolean
}

export interface GalleryRowEntry {
  key: string
  ratio: number
}

export interface GalleryRowSize {
  width: number
  height: number
}
