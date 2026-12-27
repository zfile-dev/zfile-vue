import { directoryLocation, isPreviewPage } from '~/utils/preview-page'
import useFileDataStore from '~/stores/file-data'
import type { FileSearchState } from '~/types/extension'

function scrollAreas(body: HTMLElement) {
  return [
    body.closest<HTMLElement>('.el-main'),
    body.querySelector<HTMLElement>('.el-table__body-wrapper .el-scrollbar__wrap'),
    body.querySelector<HTMLElement>('.zf-gallery-grid__body'),
  ]
}

export default function usePreviewReturn(
  body: Ref<HTMLElement | undefined>,
  ready: Readonly<Ref<boolean>>,
  search?: FileSearchState
) {
  const router = useRouter()
  const data = useFileDataStore()
  const fromSearch = ref(false)
  let saved: { directory: string; offsets: number[]; count: number; gallery: boolean } | undefined
  const location = (route: typeof router.currentRoute.value) =>
    router.resolve(directoryLocation(route)).fullPath

  watch(router.currentRoute, (to, from) => {
    if (!isPreviewPage(from) && isPreviewPage(to) && body.value) {
      fromSearch.value =
        !!search?.showSearchResult.value && window.history.state?.back === from.fullPath
      saved = {
        directory: location(from),
        offsets: scrollAreas(body.value).map((area) => area?.scrollTop ?? 0),
        count: data.loadFileSize,
        gallery: data.imgMode,
      }
    } else if (saved && !isPreviewPage(to) && location(to) !== saved.directory) {
      saved = undefined
      fromSearch.value = false
    }
  })

  watch(
    [body, ready],
    async ([element, loaded], _, onCleanup) => {
      if (!element || !loaded || !saved || isPreviewPage(router.currentRoute.value)) return
      const { offsets, count, gallery } = saved
      saved = undefined
      if (fromSearch.value) {
        search?.restoreSearch?.()
        data.imgMode = gallery
        fromSearch.value = false
      }
      let cancelled = false
      onCleanup(() => {
        cancelled = true
      })
      if (count > data.loadFileSize) {
        await data.updateLoadFileSize(Math.min(count, data.fileListSource.length))
      }
      await nextTick()
      if (cancelled) return
      // 表格挂载后才会计算可滚动高度，目录切换的回顶也在这一帧之前执行。
      requestAnimationFrame(() => {
        if (cancelled) return
        scrollAreas(element).forEach((area, index) => {
          if (area && offsets[index]) area.scrollTop = offsets[index]
        })
      })
    },
    { flush: 'post' }
  )

  return fromSearch
}
