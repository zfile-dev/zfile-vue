import type { InjectionKey } from 'vue'
import type { FileListItem } from '~/stores/file-data'
import type { MarkdownResourceContext } from '~/types/markdown'

export const previewActionsKey: InjectionKey<{
  tools: Ref<HTMLElement | undefined>
  openDownload: () => void
}> = Symbol('preview-actions')
export const previewFullscreenKey: InjectionKey<Ref<boolean>> = Symbol('preview-fullscreen')

export const previewPageKey: InjectionKey<{
  file: FileListItem
  fullscreen: Ref<boolean>
  visible: Ref<boolean>
  name: Ref<string>
  url: Ref<string>
  path: Ref<string>
  time: Ref<string>
  resourceContext: Ref<MarkdownResourceContext | undefined>
  backToDirectory: () => void
  switchFile: (name: string) => void
}> = Symbol('preview-page')

export default function usePreviewPage() {
  return inject(previewPageKey, null)
}
