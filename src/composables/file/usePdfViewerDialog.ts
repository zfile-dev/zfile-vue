import createViewerDialogState from '~/composables/file/createViewerDialogState'

const dialog = createViewerDialogState()

export default function usePdfViewerDialog() {
  return dialog
}
