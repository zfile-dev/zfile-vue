import { previewHttpError } from '~/utils/preview-error'
import { shallowRef, type Ref } from 'vue'
import type { PDFDocumentProxy, PDFDocumentLoadingTask, PDFPageProxy, RenderTask } from 'pdfjs-dist'
import {
  GlobalWorkerOptions,
  InvalidPDFException,
  ResponseException,
  TextLayer,
  getDocument,
} from 'pdfjs-dist/legacy/build/pdf.mjs'

const PDF_DOWNLOAD_PROGRESS_MAX = 90
const PDF_RENDER_PROGRESS_MIN = 95
const PDF_CANVAS_DPR_MAX = 2
const PDF_RENDER_DEBOUNCE = 24
const PDF_PAGE_METADATA_CONCURRENCY = 8
const PDF_RENDER_PREFETCH_VIEWPORTS = 1.5
const PDF_RENDER_RETAIN_VIEWPORTS = 4

interface UsePdfRendererOptions {
  fileUrl: Ref<string>
  fileName: Ref<string>
  showAllPages: Ref<boolean>
  page: Ref<number | undefined>
  pageCount: Ref<number>
  tempPage: Ref<number>
  pdfCanvasContainerRef: Ref<HTMLElement | null>
  scrollContainerRef: Ref<HTMLElement | null>
}

type PdfViewport = ReturnType<PDFPageProxy['getViewport']>

interface TextLayerTask {
  render: () => Promise<void>
  cancel?: () => void
}

interface CanvasTarget {
  pageNumber: number
  canvas: HTMLCanvasElement
  textLayerElement: HTMLElement
  wrapperElement: HTMLElement
}

if (!GlobalWorkerOptions.workerSrc) {
  GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/legacy/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString()
}

export default function usePdfRenderer({
  fileUrl,
  fileName,
  showAllPages,
  page,
  pageCount,
  tempPage,
  pdfCanvasContainerRef,
  scrollContainerRef,
}: UsePdfRendererOptions) {
  let pdfLoadingTask: PDFDocumentLoadingTask | null = null
  const pdfDocument = shallowRef<PDFDocumentProxy | null>(null)
  let renderTimer: number | null = null
  let activeLoadToken = 0
  let activeRenderToken = 0
  let viewportRenderObserver: IntersectionObserver | null = null
  let viewportRetentionObserver: IntersectionObserver | null = null
  let renderQueueRunning = false
  const textLayerTaskMap = new Map<number, TextLayerTask>()
  const canvasRenderTaskMap = new Map<HTMLCanvasElement, RenderTask>()
  const canvasTargetMap = new Map<number, CanvasTarget>()
  const pendingPageNumbers = new Set<number>()
  const renderedPageNumbers = new Set<number>()

  const isLoading = ref(true)
  const loadError = ref('')
  const loadingProgress = ref(0)
  const pageAspectRatios = shallowRef<string[]>([])
  const measuredPages = new Set<number>()

  const isRenderCancelledError = (error: unknown) => {
    const err = error as { name?: string; message?: string }
    return (
      err?.name === 'RenderingCancelledException' ||
      err?.name === 'AbortException' ||
      err?.message?.includes('Cannot use the same canvas during multiple render() operations')
    )
  }

  const getCurrentPageList = () => {
    if (showAllPages.value) {
      return Array.from({ length: pageCount.value }, (_, index) => index + 1)
    }
    return [page.value || 1]
  }

  const collectCanvasTargets = (): CanvasTarget[] => {
    const rootElement = pdfCanvasContainerRef.value
    if (!rootElement) {
      return []
    }

    const currentPageSet = new Set(getCurrentPageList())
    return Array.from(rootElement.querySelectorAll<HTMLElement>('[data-page-wrapper]'))
      .map((wrapperElement) => {
        const pageNumber = Number.parseInt(wrapperElement.dataset.pageWrapper || '', 10)
        if (!currentPageSet.has(pageNumber)) {
          return null
        }
        const canvas = wrapperElement.querySelector<HTMLCanvasElement>('canvas[data-page-number]')
        const textLayerElement = wrapperElement.querySelector<HTMLElement>(
          '.pdf-page-text-layer[data-text-layer-page]'
        )
        if (!canvas || !textLayerElement) {
          return null
        }
        return { pageNumber, canvas, textLayerElement, wrapperElement }
      })
      .filter((item): item is CanvasTarget => Boolean(item))
  }

  const refreshCanvasTargetMap = () => {
    canvasTargetMap.clear()
    for (const target of collectCanvasTargets()) {
      canvasTargetMap.set(target.pageNumber, target)
    }
  }

  const getRenderScale = (pageProxy: PDFPageProxy, target: CanvasTarget) => {
    const baseViewport = pageProxy.getViewport({ scale: 1 })
    const containerWidth = target.wrapperElement.clientWidth
    if (containerWidth <= 0 || baseViewport.width <= 0) {
      throw new Error(`PDF 第 ${target.pageNumber} 页渲染尺寸无效`)
    }
    // 缩放由页面容器宽度控制，避免重复乘缩放比例。
    return containerWidth / baseViewport.width
  }

  const cancelTextLayerTask = (pageNumber: number) => {
    const task = textLayerTaskMap.get(pageNumber)
    if (task?.cancel) {
      task.cancel()
    }
    textLayerTaskMap.delete(pageNumber)
  }

  const cancelAllTextLayerTask = () => {
    for (const pageNumber of textLayerTaskMap.keys()) {
      cancelTextLayerTask(pageNumber)
    }
  }

  const waitRenderTaskSettled = async (
    renderTask: RenderTask | null,
    pageNumber: number | string
  ) => {
    if (!renderTask?.promise) {
      return
    }

    try {
      await renderTask.promise
    } catch (error) {
      if (isRenderCancelledError(error)) {
        return
      }
      console.warn('[PdfViewer] 页面渲染任务结束异常', { pageNumber, error })
    }
  }

  const cancelCanvasRenderTask = (canvas: HTMLCanvasElement) => {
    const renderTask = canvasRenderTaskMap.get(canvas)
    if (renderTask?.cancel) {
      renderTask.cancel()
    }
    return renderTask || null
  }

  const cancelAllCanvasRenderTask = () => {
    for (const canvas of canvasRenderTaskMap.keys()) {
      cancelCanvasRenderTask(canvas)
    }
  }

  const cleanupStaleCanvasRenderTask = (validCanvasList: HTMLCanvasElement[]) => {
    const validCanvasSet = new Set(validCanvasList)
    for (const canvas of canvasRenderTaskMap.keys()) {
      if (!validCanvasSet.has(canvas)) {
        cancelCanvasRenderTask(canvas)
      }
    }
  }

  const cleanupStaleTextLayerTask = (validPageList: number[]) => {
    const validPageSet = new Set(validPageList)
    for (const pageNumber of textLayerTaskMap.keys()) {
      if (!validPageSet.has(pageNumber)) {
        cancelTextLayerTask(pageNumber)
      }
    }
  }

  const yieldToNextFrame = () => {
    return new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => resolve())
    })
  }

  const disconnectPageObservers = () => {
    viewportRenderObserver?.disconnect()
    viewportRetentionObserver?.disconnect()
    viewportRenderObserver = null
    viewportRetentionObserver = null
  }

  const releasePageRender = (pageNumber: number) => {
    const target = canvasTargetMap.get(pageNumber)
    if (!target) {
      return
    }

    pendingPageNumbers.delete(pageNumber)
    renderedPageNumbers.delete(pageNumber)
    cancelTextLayerTask(pageNumber)
    cancelCanvasRenderTask(target.canvas)
    target.textLayerElement.replaceChildren()
    target.canvas.width = 1
    target.canvas.height = 1
    target.canvas.style.width = '100%'
    target.canvas.style.height = '100%'
  }

  const getTargetsWithinViewport = (viewportCount: number) => {
    const scrollElement = scrollContainerRef.value
    if (!scrollElement) {
      return []
    }

    const rootRect = scrollElement.getBoundingClientRect()
    const margin = scrollElement.clientHeight * viewportCount
    return Array.from(canvasTargetMap.values()).filter((target) => {
      const targetRect = target.wrapperElement.getBoundingClientRect()
      return (
        targetRect.bottom >= rootRect.top - margin && targetRect.top <= rootRect.bottom + margin
      )
    })
  }

  const sortTargetsByViewportDistance = (targets: CanvasTarget[]) => {
    const scrollElement = scrollContainerRef.value
    if (!scrollElement) {
      return targets
    }

    const rootRect = scrollElement.getBoundingClientRect()
    const viewportCenter = (rootRect.top + rootRect.bottom) / 2
    return [...targets].sort((leftTarget, rightTarget) => {
      const leftRect = leftTarget.wrapperElement.getBoundingClientRect()
      const rightRect = rightTarget.wrapperElement.getBoundingClientRect()
      const leftDistance = Math.abs((leftRect.top + leftRect.bottom) / 2 - viewportCenter)
      const rightDistance = Math.abs((rightRect.top + rightRect.bottom) / 2 - viewportCenter)
      return leftDistance - rightDistance
    })
  }

  const renderTextLayerForPage = async (
    pageProxy: PDFPageProxy,
    pageNumber: number,
    textLayerElement: HTMLElement,
    viewport: PdfViewport,
    renderToken: number
  ) => {
    if (renderToken !== activeRenderToken || !renderedPageNumbers.has(pageNumber)) {
      return
    }
    cancelTextLayerTask(pageNumber)

    const textContent = await pageProxy.getTextContent()
    if (renderToken !== activeRenderToken || !renderedPageNumbers.has(pageNumber)) {
      return
    }
    textLayerElement.replaceChildren()

    const textLayer = new TextLayer({
      textContentSource: textContent,
      container: textLayerElement,
      viewport,
    } as never) as unknown as TextLayerTask

    textLayerTaskMap.set(pageNumber, textLayer)

    try {
      await textLayer.render()
    } catch (error) {
      const err = error as { name?: string }
      if (err?.name === 'AbortException') {
        return
      }
      throw error
    } finally {
      if (textLayerTaskMap.get(pageNumber) === textLayer) {
        textLayerTaskMap.delete(pageNumber)
      }
    }
  }

  const renderSinglePage = async (target: CanvasTarget, renderToken: number): Promise<boolean> => {
    const { pageNumber, canvas, textLayerElement } = target
    if (!pdfDocument.value) {
      return false
    }

    const pageProxy = await pdfDocument.value.getPage(pageNumber)
    if (renderToken !== activeRenderToken) {
      return false
    }

    if (!measuredPages.has(pageNumber)) {
      const ratios = pageAspectRatios.value.slice()
      ratios[pageNumber - 1] = getPageRatio(pageProxy)
      measuredPages.add(pageNumber)
      pageAspectRatios.value = ratios
    }

    const previousRenderTask = cancelCanvasRenderTask(canvas)
    if (previousRenderTask) {
      await waitRenderTaskSettled(previousRenderTask, pageNumber)
      if (canvasRenderTaskMap.get(canvas) === previousRenderTask) {
        canvasRenderTaskMap.delete(canvas)
      }
    }
    if (renderToken !== activeRenderToken) {
      return false
    }

    const viewport = pageProxy.getViewport({ scale: getRenderScale(pageProxy, target) })
    const viewportWidth = Math.floor(viewport.width)
    const viewportHeight = Math.floor(viewport.height)
    const pixelRatio = Math.min(window.devicePixelRatio || 1, PDF_CANVAS_DPR_MAX)
    const canvasWidth = Math.floor(viewport.width * pixelRatio)
    const canvasHeight = Math.floor(viewport.height * pixelRatio)
    const renderCanvas = document.createElement('canvas')
    renderCanvas.width = canvasWidth
    renderCanvas.height = canvasHeight

    const renderContext = renderCanvas.getContext('2d', {
      alpha: false,
      willReadFrequently: false,
    })
    if (!renderContext) {
      return false
    }

    renderContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    renderContext.clearRect(0, 0, viewport.width, viewport.height)

    let renderTask: RenderTask | null = null

    try {
      renderTask = pageProxy.render({
        canvas: renderCanvas,
        canvasContext: renderContext,
        viewport,
      })
      canvasRenderTaskMap.set(canvas, renderTask)
      await renderTask.promise
      if (renderToken !== activeRenderToken) {
        return false
      }

      const context = canvas.getContext('2d', {
        alpha: false,
        willReadFrequently: false,
      })
      if (!context) {
        return false
      }

      const isCanvasSizeChanged = canvas.width !== canvasWidth || canvas.height !== canvasHeight
      if (isCanvasSizeChanged) {
        canvas.width = canvasWidth
        canvas.height = canvasHeight
      }
      canvas.style.width = `${viewportWidth}px`
      canvas.style.height = `${viewportHeight}px`

      context.setTransform(1, 0, 0, 1, 0, 0)
      if (!isCanvasSizeChanged) {
        context.clearRect(0, 0, canvas.width, canvas.height)
      }
      context.drawImage(renderCanvas, 0, 0)

      renderedPageNumbers.add(pageNumber)
      void renderTextLayerForPage(
        pageProxy,
        pageNumber,
        textLayerElement,
        viewport,
        renderToken
      ).catch((error) => {
        if (renderToken !== activeRenderToken || isRenderCancelledError(error)) {
          return
        }
        console.warn('[PdfViewer] PDF 文字层渲染失败', { pageNumber, error })
      })
      return true
    } catch (error) {
      if (isRenderCancelledError(error)) {
        return false
      }
      throw error
    } finally {
      if (renderTask && canvasRenderTaskMap.get(canvas) === renderTask) {
        canvasRenderTaskMap.delete(canvas)
      }
    }
  }

  const queuePageRender = (pageNumber: number) => {
    if (!canvasTargetMap.has(pageNumber) || renderedPageNumbers.has(pageNumber)) {
      return
    }
    pendingPageNumbers.add(pageNumber)
  }

  const pickNextQueuedTarget = () => {
    const queuedTargets = Array.from(pendingPageNumbers)
      .map((pageNumber) => canvasTargetMap.get(pageNumber))
      .filter((target): target is CanvasTarget => Boolean(target))
    return sortTargetsByViewportDistance(queuedTargets)[0]
  }

  const runRenderQueue = async () => {
    if (renderQueueRunning) {
      return
    }

    renderQueueRunning = true
    try {
      while (pendingPageNumbers.size > 0) {
        const target = pickNextQueuedTarget()
        if (!target) {
          pendingPageNumbers.clear()
          break
        }

        pendingPageNumbers.delete(target.pageNumber)
        if (renderedPageNumbers.has(target.pageNumber)) {
          continue
        }

        const renderToken = activeRenderToken
        await renderSinglePage(target, renderToken)
        if (renderToken !== activeRenderToken) {
          continue
        }
        await yieldToNextFrame()
      }
    } catch (error) {
      console.error('[PdfViewer] 可视区页面渲染失败', error)
    } finally {
      renderQueueRunning = false
      if (pendingPageNumbers.size > 0) {
        void runRenderQueue()
      }
    }
  }

  const setupPageObservers = () => {
    disconnectPageObservers()
    if (!showAllPages.value) {
      return
    }

    const scrollElement = scrollContainerRef.value
    if (!scrollElement) {
      return
    }

    const renderMargin = Math.round(scrollElement.clientHeight * PDF_RENDER_PREFETCH_VIEWPORTS)
    const retentionMargin = Math.round(scrollElement.clientHeight * PDF_RENDER_RETAIN_VIEWPORTS)

    viewportRenderObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const wrapperElement = entry.target as HTMLElement
          const pageNumber = Number.parseInt(wrapperElement.dataset.pageWrapper || '', 10)
          if (!Number.isInteger(pageNumber)) {
            continue
          }
          if (entry.isIntersecting) {
            queuePageRender(pageNumber)
          } else {
            pendingPageNumbers.delete(pageNumber)
          }
        }
        void runRenderQueue()
      },
      {
        root: scrollElement,
        rootMargin: `${renderMargin}px 0px`,
      }
    )

    viewportRetentionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            continue
          }
          const wrapperElement = entry.target as HTMLElement
          const pageNumber = Number.parseInt(wrapperElement.dataset.pageWrapper || '', 10)
          if (Number.isInteger(pageNumber)) {
            releasePageRender(pageNumber)
          }
        }
      },
      {
        root: scrollElement,
        rootMargin: `${retentionMargin}px 0px`,
      }
    )

    for (const target of canvasTargetMap.values()) {
      viewportRenderObserver.observe(target.wrapperElement)
      viewportRetentionObserver.observe(target.wrapperElement)
    }

    for (const target of getTargetsWithinViewport(PDF_RENDER_PREFETCH_VIEWPORTS)) {
      queuePageRender(target.pageNumber)
    }
    void runRenderQueue()
  }

  const renderCurrentPages = async (renderToken: number) => {
    await nextTick()
    if (!pdfDocument.value || renderToken !== activeRenderToken) {
      return
    }

    refreshCanvasTargetMap()
    const targets = Array.from(canvasTargetMap.values())
    if (targets.length === 0) {
      return
    }

    cleanupStaleTextLayerTask(targets.map((target) => target.pageNumber))
    cleanupStaleCanvasRenderTask(targets.map((target) => target.canvas))

    const initialTargets = isLoading.value
      ? targets.filter((target) => target.pageNumber === (page.value ?? 1))
      : showAllPages.value
        ? sortTargetsByViewportDistance(getTargetsWithinViewport(0.25))
        : targets
    if (initialTargets.length === 0 && targets[0]) {
      initialTargets.push(targets[0])
    }

    let renderedCount = 0
    for (const target of initialTargets) {
      if (renderToken !== activeRenderToken) {
        return
      }
      await renderSinglePage(target, renderToken)
      if (renderToken !== activeRenderToken) return
      renderedCount += 1

      if (isLoading.value) {
        const renderProgress = Math.round((renderedCount / initialTargets.length) * 10)
        loadingProgress.value = Math.min(100, PDF_RENDER_PROGRESS_MIN + renderProgress)
      }

      if (showAllPages.value && renderedCount < initialTargets.length) {
        await yieldToNextFrame()
      }
    }

    if (renderToken === activeRenderToken) {
      setupPageObservers()
    }
  }

  const scheduleRerender = () => {
    if (isLoading.value || loadError.value || !pdfDocument.value) {
      return
    }

    if (renderTimer) {
      window.clearTimeout(renderTimer)
      renderTimer = null
    }

    disconnectPageObservers()
    pendingPageNumbers.clear()
    renderedPageNumbers.clear()
    cancelAllTextLayerTask()
    cancelAllCanvasRenderTask()
    const renderToken = ++activeRenderToken
    renderTimer = window.setTimeout(() => {
      renderTimer = null
      void renderCurrentPages(renderToken).catch((error) => {
        console.error('[PdfViewer] 重新渲染页面失败', error)
      })
    }, PDF_RENDER_DEBOUNCE)
  }

  const getPageRatio = (pdfPage: PDFPageProxy) => {
    const viewport = pdfPage.getViewport({ scale: 1 })
    if (viewport.width <= 0 || viewport.height <= 0) {
      throw new Error(`PDF 第 ${pdfPage.pageNumber} 页尺寸无效`)
    }
    return `${viewport.width} / ${viewport.height}`
  }

  watch(
    [pdfDocument, showAllPages, isLoading],
    async ([doc, continuous, loading], _, onCleanup) => {
      if (!doc || !continuous || loading || loadError.value) return
      let active = true
      onCleanup(() => {
        active = false
      })
      for (let start = 1; start <= doc.numPages; start += PDF_PAGE_METADATA_CONCURRENCY) {
        await yieldToNextFrame()
        if (!active) return
        const pages = Array.from(
          { length: Math.min(PDF_PAGE_METADATA_CONCURRENCY, doc.numPages - start + 1) },
          (_, i) => start + i
        ).filter((number) => !measuredPages.has(number))
        if (!pages.length) continue
        const results = await Promise.allSettled(
          pages.map(async (number) => getPageRatio(await doc.getPage(number)))
        )
        if (!active) return
        const ratios = pageAspectRatios.value.slice()
        results.forEach((result, i) => {
          if (result.status === 'fulfilled') {
            ratios[pages[i] - 1] = result.value
            measuredPages.add(pages[i])
          } else {
            console.warn('[PdfViewer] 页面尺寸读取失败', pages[i], result.reason)
          }
        })
        pageAspectRatios.value = ratios
      }
    }
  )

  const resetPdfState = () => {
    pageCount.value = 1
    tempPage.value = 1
    loadingProgress.value = 0
    measuredPages.clear()
    pageAspectRatios.value = []
  }

  const closePdfDocument = async () => {
    activeLoadToken += 1
    const currentLoadingTask = pdfLoadingTask
    pdfLoadingTask = null
    const currentDocument = pdfDocument.value
    pdfDocument.value = null
    if (renderTimer) {
      window.clearTimeout(renderTimer)
      renderTimer = null
    }

    disconnectPageObservers()
    pendingPageNumbers.clear()
    renderedPageNumbers.clear()
    activeRenderToken += 1
    cancelAllTextLayerTask()
    canvasTargetMap.clear()
    const activeRenderTaskEntries = Array.from(canvasRenderTaskMap.entries())
    cancelAllCanvasRenderTask()

    await Promise.all(
      activeRenderTaskEntries.map(async ([canvas, renderTask]) => {
        await waitRenderTaskSettled(renderTask, 'closePdfDocument')
        if (canvasRenderTaskMap.get(canvas) === renderTask) {
          canvasRenderTaskMap.delete(canvas)
        }
      })
    )

    if (currentLoadingTask?.destroy) {
      try {
        await currentLoadingTask.destroy()
      } catch (error) {
        console.warn('[PdfViewer] 销毁旧加载任务失败', error)
      }
    }

    if (!currentLoadingTask && currentDocument?.destroy) {
      try {
        await currentDocument.destroy()
      } catch (error) {
        console.warn('[PdfViewer] 销毁旧文档失败', error)
      }
    }
  }

  const loadPdfDocument = async () => {
    const currentFileUrl = fileUrl.value
    const closing = closePdfDocument()
    const loadToken = activeLoadToken
    isLoading.value = true
    loadError.value = ''
    await closing
    if (loadToken !== activeLoadToken) return
    resetPdfState()
    if (!currentFileUrl) {
      loadError.value = '缺少文件地址，请重新打开文件。'
      isLoading.value = false
      return
    }

    try {
      const loadingTask = getDocument({
        url: currentFileUrl,
        withCredentials: false,
      })

      pdfLoadingTask = loadingTask

      loadingTask.onProgress = (progressData: { loaded: number; total: number }) => {
        if (loadToken !== activeLoadToken || !progressData?.total) {
          return
        }
        const progressValue = Math.round(
          (progressData.loaded / progressData.total) * PDF_DOWNLOAD_PROGRESS_MAX
        )
        loadingProgress.value = Math.min(PDF_DOWNLOAD_PROGRESS_MAX, progressValue)
      }

      const documentProxy = await loadingTask.promise
      if (loadToken !== activeLoadToken) {
        await documentProxy.destroy()
        return
      }

      pdfDocument.value = documentProxy
      pageCount.value = documentProxy.numPages || 1
      page.value = showAllPages.value ? undefined : Math.min(page.value || 1, pageCount.value)
      tempPage.value = page.value || 1

      const targetPage = page.value ?? 1
      const firstPage = await documentProxy.getPage(targetPage)
      if (loadToken !== activeLoadToken) return
      measuredPages.add(targetPage)
      pageAspectRatios.value = Array<string>(pageCount.value).fill(getPageRatio(firstPage))
      loadingProgress.value = PDF_RENDER_PROGRESS_MIN

      const renderToken = ++activeRenderToken
      await renderCurrentPages(renderToken)
      if (loadToken !== activeLoadToken) {
        return
      }

      loadingProgress.value = 100
      isLoading.value = false
      console.info('[PdfViewer] PDF 加载完成', {
        fileName: fileName.value,
        pageCount: pageCount.value,
        showAllPages: showAllPages.value,
      })
    } catch (error) {
      if (loadToken !== activeLoadToken) {
        return
      }
      console.error('[PdfViewer] PDF 加载失败', error)
      if (error instanceof InvalidPDFException) {
        loadError.value = '文件内容无效，请检查源文件是否为完整的 PDF。'
      } else if (error instanceof ResponseException && error.status) {
        loadError.value = previewHttpError(error.status)
      } else if (error instanceof Error && error.name === 'PasswordException') {
        loadError.value = '此 PDF 受密码保护，请下载后使用支持密码的阅读器打开。'
      } else {
        loadError.value = '请检查文件是否有效或网络连接。'
      }
      isLoading.value = false
    }
  }

  const stopRenderer = async () => {
    if (renderTimer) {
      window.clearTimeout(renderTimer)
      renderTimer = null
    }
    await closePdfDocument()
  }

  watch(
    () => fileUrl.value,
    () => {
      void loadPdfDocument()
    },
    { immediate: true }
  )

  onUnmounted(() => {
    void stopRenderer()
  })

  return {
    pdfDocument,
    isLoading,
    loadError,
    loadingProgress,
    pageAspectRatios,
    scheduleRerender,
    loadPdfDocument,
    closePdfDocument,
    stopRenderer,
  }
}
