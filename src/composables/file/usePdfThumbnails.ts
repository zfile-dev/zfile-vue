import { onScopeDispose, reactive, watch, type Ref, type ShallowRef } from 'vue'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'

export default function usePdfThumbnails(
  document: Readonly<ShallowRef<PDFDocumentProxy | null>>,
  container: Readonly<Ref<HTMLElement | null>>
) {
  const states = reactive(new Map<number, 'loading' | 'ready' | 'error'>())
  const ratios = reactive(new Map<number, string>())
  const pending = new Map<number, HTMLCanvasElement>()
  let observer: IntersectionObserver | null = null
  let task: RenderTask | null = null
  let revision = 0
  let running = false

  const run = async () => {
    if (running) return
    running = true
    try {
      while (pending.size && document.value) {
        const [pageNumber, canvas] = pending.entries().next().value!
        pending.delete(pageNumber)
        const version = revision
        const current = document.value
        states.set(pageNumber, 'loading')
        try {
          const page = await current.getPage(pageNumber)
          if (version !== revision || !canvas.isConnected) continue
          const size = page.getViewport({ scale: 1 })
          ratios.set(pageNumber, `${size.width} / ${size.height}`)
          const viewport = page.getViewport({ scale: 264 / size.width })
          const buffer = window.document.createElement('canvas')
          buffer.width = Math.ceil(viewport.width)
          buffer.height = Math.ceil(viewport.height)
          task = page.render({ canvas: buffer, viewport })
          await task.promise
          if (version !== revision || !canvas.isConnected || !states.has(pageNumber)) continue
          const context = canvas.getContext('2d')
          if (!context) throw new Error('无法创建 PDF 缩略图画布')
          canvas.width = buffer.width
          canvas.height = buffer.height
          context.drawImage(buffer, 0, 0)
          states.set(pageNumber, 'ready')
        } catch (cause) {
          if (version !== revision || !states.has(pageNumber)) continue
          console.error('[PdfViewer] 渲染缩略图失败', { pageNumber, cause })
          states.set(pageNumber, 'error')
        } finally {
          task = null
        }
      }
    } finally {
      running = false
    }
  }

  const reset = () => {
    revision += 1
    observer?.disconnect()
    observer = null
    task?.cancel()
    pending.clear()
    states.clear()
    container.value?.querySelectorAll('canvas').forEach((canvas) => {
      canvas.width = 1
      canvas.height = 1
    })
  }

  const retry = (pageNumber: number) => {
    const canvas = container.value?.querySelector<HTMLCanvasElement>(
      `[data-pdf-thumbnail="${pageNumber}"] canvas`
    )
    if (!canvas || !document.value) return
    pending.set(pageNumber, canvas)
    void run()
  }

  watch(
    [document, container],
    () => {
      reset()
      if (!document.value || !container.value) return
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const pageNumber = Number((entry.target as HTMLElement).dataset.pdfThumbnail)
            const canvas = entry.target.querySelector('canvas')!
            if (entry.isIntersecting) {
              if (!states.has(pageNumber)) pending.set(pageNumber, canvas)
            } else {
              pending.delete(pageNumber)
              states.delete(pageNumber)
              canvas.width = 1
              canvas.height = 1
            }
          }
          void run()
        },
        { root: container.value, rootMargin: '300px 0px' }
      )
      container.value
        .querySelectorAll('[data-pdf-thumbnail]')
        .forEach((element) => observer!.observe(element))
    },
    { flush: 'post' }
  )

  watch(document, () => ratios.clear(), { flush: 'sync' })
  onScopeDispose(reset)
  return { states, ratios, retry }
}
