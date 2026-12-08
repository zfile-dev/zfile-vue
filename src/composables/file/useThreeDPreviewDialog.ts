import createViewerDialogState from '~/composables/file/createViewerDialogState'

const dialog = createViewerDialogState()

export default function useThreeDPreviewDialog() {
  return dialog
}
