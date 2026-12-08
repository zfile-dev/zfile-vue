import createViewerDialogState from '~/composables/file/createViewerDialogState'

const { visible, name, url, open: openViewer } = createViewerDialogState()
const path = ref('')
const time = ref('')

export default function useKkFileViewDialog() {
  const open = (fileName: string, fileUrl: string, filePath = '', fileTime = '') => {
    path.value = filePath
    time.value = fileTime
    openViewer(fileName, fileUrl)
  }

  return {
    open,
    visible,
    name,
    url,
    path,
    time,
  }
}
