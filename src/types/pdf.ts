export interface PdfNavigationTarget {
  pageNumber: number
  top: number | null
}

export interface PdfOutlineEntry {
  id: string
  title: string
  depth: number
  ancestors: string[]
  hasChildren: boolean
  target: PdfNavigationTarget | null
}
