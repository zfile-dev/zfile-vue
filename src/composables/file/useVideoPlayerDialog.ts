import createViewerDialogState from '~/composables/file/createViewerDialogState'

const dialog = createViewerDialogState()

export default function useVideoPlayerDialog() {
  return dialog
}
