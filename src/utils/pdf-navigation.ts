import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PdfNavigationTarget, PdfOutlineEntry } from '~/types/pdf'

type PdfOutline = NonNullable<Awaited<ReturnType<PDFDocumentProxy['getOutline']>>>
type DestinationDocument = Pick<PDFDocumentProxy, 'numPages' | 'getDestination' | 'getPageIndex'>

export async function resolvePdfDestination(
  document: DestinationDocument,
  destination: PdfOutline[number]['dest']
): Promise<PdfNavigationTarget> {
  const explicit =
    typeof destination === 'string' ? await document.getDestination(destination) : destination
  if (!Array.isArray(explicit) || explicit.length < 2) {
    throw new Error('PDF 目录目标不存在')
  }
  const pageIndex =
    typeof explicit[0] === 'number' ? explicit[0] : await document.getPageIndex(explicit[0])
  if (!Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= document.numPages) {
    throw new Error('PDF 目录目标页码无效')
  }
  const mode = explicit[1]?.name
  const top =
    mode === 'XYZ'
      ? explicit[3]
      : mode === 'FitH' || mode === 'FitBH'
        ? explicit[2]
        : mode === 'FitR'
          ? explicit[5]
          : null
  return {
    pageNumber: pageIndex + 1,
    top: typeof top === 'number' && Number.isFinite(top) ? top : null,
  }
}

export async function readPdfOutline(document: PDFDocumentProxy): Promise<PdfOutlineEntry[]> {
  const outline = await document.getOutline()
  if (!outline) return []
  const pending: { entry: PdfOutlineEntry; dest: PdfOutline[number]['dest'] }[] = []
  const visit = (items: PdfOutline, ancestors: string[]) => {
    items.forEach((item, index) => {
      const id = ancestors.length ? `${ancestors[ancestors.length - 1]}/${index}` : String(index)
      pending.push({
        entry: {
          id,
          title: item.title,
          depth: ancestors.length,
          ancestors,
          hasChildren: item.items.length > 0,
          target: null,
        },
        dest: item.dest,
      })
      visit(item.items, [...ancestors, id])
    })
  }
  visit(outline, [])
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(4, pending.length) }, async () => {
      while (next < pending.length) {
        const item = pending[next++]
        if (item.dest !== null) item.entry.target = await resolvePdfDestination(document, item.dest)
      }
    })
  )
  return pending.map(({ entry }) => entry)
}
