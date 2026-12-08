import { onScopeDispose, ref, watch, type ShallowRef } from 'vue'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PdfOutlineEntry } from '~/types/pdf'
import { readPdfOutline } from '~/utils/pdf-navigation'

export default function usePdfOutline(document: Readonly<ShallowRef<PDFDocumentProxy | null>>) {
  const entries = ref<PdfOutlineEntry[]>([])
  const loading = ref(false)
  const error = ref(false)
  let revision = 0

  const load = async () => {
    const version = ++revision
    const current = document.value
    entries.value = []
    error.value = false
    loading.value = current !== null
    if (!current) return
    try {
      const result = await readPdfOutline(current)
      if (version === revision) entries.value = result
    } catch (cause) {
      if (version !== revision) return
      console.error('[PdfViewer] 读取文档目录失败', cause)
      error.value = true
    } finally {
      if (version === revision) loading.value = false
    }
  }

  watch(document, () => void load(), { immediate: true, flush: 'sync' })
  onScopeDispose(() => {
    revision += 1
  })
  return { entries, loading, error, reload: load }
}
