import useDialog from '~/components/common/dialog/useDialog'

export default function createViewerDialogState() {
  const { visible, openDialog } = useDialog()
  const name = ref('')
  const url = ref('')

  const open = (fileName: string, fileUrl = '') => {
    name.value = fileName
    url.value = fileUrl
    openDialog()
  }

  return { visible, name, url, open }
}
