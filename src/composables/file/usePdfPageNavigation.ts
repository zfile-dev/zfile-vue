import { computed, nextTick, onScopeDispose, ref, watch, type Ref, type ShallowRef } from 'vue'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PdfNavigationTarget } from '~/types/pdf'

interface Options {
  document: Readonly<ShallowRef<PDFDocumentProxy | null>>
  scrollContainer: Ref<HTMLElement | null>
  canvasContainer: Ref<HTMLElement | null>
  showAllPages: Ref<boolean>
  page: Ref<number | undefined>
  tempPage: Ref<number>
  pageCount: Ref<number>
  isLoading: Ref<boolean>
  pageAspectRatios: Ref<string[]>
}

export default function usePdfPageNavigation(options: Options) {
  const {
    document,
    scrollContainer,
    canvasContainer,
    showAllPages,
    page,
    tempPage,
    pageCount,
    isLoading,
  } = options
  const visiblePage = ref(1)
  const currentPage = computed(() => (showAllPages.value ? visiblePage.value : (page.value ?? 1)))
  let frame: number | null = null
  let revision = 0

  const syncVisiblePage = () => {
    if (!showAllPages.value || isLoading.value || !scrollContainer.value) return
    const container = scrollContainer.value
    if (
      container.scrollHeight > container.clientHeight &&
      container.scrollHeight - container.scrollTop - container.clientHeight <= 1
    ) {
      visiblePage.value = pageCount.value
      return
    }
    const root = container.getBoundingClientRect()
    const wrappers = canvasContainer.value?.querySelectorAll<HTMLElement>('[data-page-wrapper]')
    if (!wrappers?.length) return
    const readingLine = root.top + Math.min(80, root.height / 4)
    let low = 0
    let high = wrappers.length - 1
    while (low < high) {
      const middle = Math.floor((low + high) / 2)
      if (wrappers[middle].getBoundingClientRect().bottom <= readingLine) low = middle + 1
      else high = middle
    }
    const target = wrappers[low]
    if (target) visiblePage.value = Number(target.dataset.pageWrapper)
  }

  watch(options.pageAspectRatios, async () => {
    const root = scrollContainer.value
    if (!root || !showAllPages.value || isLoading.value || !root.scrollTop) return
    syncVisiblePage()
    const anchor = canvasContainer.value?.querySelector<HTMLElement>(
      `[data-page-wrapper="${visiblePage.value}"]`
    )
    if (!anchor?.clientHeight) return
    const scrollTop = root.scrollTop
    const readingOffset = root.getBoundingClientRect().top - anchor.getBoundingClientRect().top
    const oldHeight = anchor.clientHeight
    await nextTick()
    if (!anchor.isConnected || root.scrollTop !== scrollTop) return
    root.scrollTop +=
      anchor.getBoundingClientRect().top -
      root.getBoundingClientRect().top +
      (readingOffset > 0 ? (readingOffset * anchor.clientHeight) / oldHeight : readingOffset)
  })

  const onScroll = () => {
    if (frame !== null) return
    frame = requestAnimationFrame(() => {
      frame = null
      syncVisiblePage()
    })
  }

  const navigate = async ({ pageNumber, top }: PdfNavigationTarget) => {
    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > pageCount.value ||
      isLoading.value
    )
      return
    const version = ++revision
    const currentDocument = document.value
    visiblePage.value = pageNumber
    tempPage.value = pageNumber
    if (!showAllPages.value) page.value = pageNumber
    let topRatio = 0
    if (top !== null && currentDocument) {
      let pdfPage
      try {
        pdfPage = await currentDocument.getPage(pageNumber)
      } catch (error) {
        if (version !== revision) return
        throw error
      }
      const viewport = pdfPage.getViewport({ scale: 1 })
      topRatio = Math.max(
        0,
        Math.min(1, viewport.convertToViewportPoint(0, top)[1] / viewport.height)
      )
    }
    await nextTick()
    if (version !== revision || currentDocument !== document.value) return
    const root = scrollContainer.value
    const target = canvasContainer.value?.querySelector<HTMLElement>(
      `[data-page-wrapper="${pageNumber}"]`
    )
    if (!root || !target) return
    const relativeTop =
      target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop
    root.scrollTop = Math.max(0, relativeTop + topRatio * target.clientHeight - 16)
  }

  watch(currentPage, (value) => {
    tempPage.value = value
  })
  watch(showAllPages, async (continuous) => {
    const target = continuous ? (page.value ?? 1) : visiblePage.value
    page.value = continuous ? undefined : target
    await navigate({ pageNumber: target, top: null })
  })
  watch(
    document,
    () => {
      revision += 1
      visiblePage.value = 1
    },
    { flush: 'sync' }
  )
  onScopeDispose(() => {
    revision += 1
    if (frame !== null) cancelAnimationFrame(frame)
  })
  return { currentPage, onScroll, navigate }
}
