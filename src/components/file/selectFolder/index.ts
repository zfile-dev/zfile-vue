import { createApp, h, ref } from 'vue'
import type {
  SelectFolderCloseResult,
  SelectFolderConfirmResult,
  SelectFolderController,
} from './types'

const createDialog = async (
  title: string,
  storageKey: string,
  basePath: string,
  context: string
): Promise<SelectFolderConfirmResult> => {
  const { default: SelectFolder } = await import('./SelectFolder.vue')
  return new Promise<SelectFolderConfirmResult>((resolve, reject) => {
    const mountNode = document.createElement('div')
    const visible = ref(true)
    const loading = ref(false)
    let settled = false
    let closed = false

    const unmountDialog = () => {
      if (closed) {
        return
      }
      closed = true
      Instance.unmount()
      document.body.removeChild(mountNode)
    }

    const closeDialog = () => {
      visible.value = false
    }

    const setLoading = (value: boolean) => {
      loading.value = value
    }

    const controller: SelectFolderController = {
      setLoading,
      close: closeDialog,
    }

    const Instance = createApp({
      render() {
        return h(SelectFolder, {
          modelValue: visible.value,
          title,
          context,
          storageKey,
          basePath,
          loading: loading.value,
          'onUpdate:modelValue': (value: boolean) => {
            visible.value = value
          },
          onConfirm: ({ value }: { value: string }) => {
            if (settled) {
              return
            }
            settled = true
            setLoading(true)
            resolve({
              value,
              type: 'confirm',
              controller,
            })
          },
          onClose: (result: SelectFolderCloseResult) => {
            visible.value = false
            if (!settled) {
              settled = true
              reject(result)
            }
          },
          onClosed: unmountDialog,
        })
      },
    })

    document.body.appendChild(mountNode)
    Instance.mount(mountNode)
  })
}

export default createDialog
