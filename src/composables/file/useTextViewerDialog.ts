import createViewerDialogState from '~/composables/file/createViewerDialogState'

import type { MarkdownResourceContext } from '~/types/markdown'

const dialog = createViewerDialogState()
const resourceContext = shallowRef<MarkdownResourceContext>()
const open = (fileName: string, fileUrl = '', context?: MarkdownResourceContext) => {
  resourceContext.value = context
  dialog.open(fileName, fileUrl)
}

export default function useTextViewerDialog() {
  return { ...dialog, open, resourceContext }
}
