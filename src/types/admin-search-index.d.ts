declare module 'virtual:admin-search-index' {
  export interface AdminSearchIndexEntry {
    type: 'tab' | 'section' | 'field'
    title: string
    tab?: string
    context?: string
    keywords?: string[]
    anchors?: string[]
  }

  const adminSearchIndex: Record<string, AdminSearchIndexEntry[]>
  export default adminSearchIndex
}
