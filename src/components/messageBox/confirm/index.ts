import { createApp } from 'vue'
import MessageBoxConfirmDialog from './MessageBoxConfirmDialog.vue'
import type { ConfirmAction, ConfirmOptions } from './types'
import { normalizeAction } from '../shared'

const resolveArgs = (
  message: string,
  titleOrOptions?: string | ConfirmOptions,
  options: ConfirmOptions = {}
) => {
  let title = '提示'
  let mergedOptions = options

  if (typeof titleOrOptions === 'string') {
    title = titleOrOptions || title
  } else if (titleOrOptions) {
    mergedOptions = titleOrOptions
  }

  if (mergedOptions.title) {
    title = mergedOptions.title
  }

  return {
    title,
    message,
    options: mergedOptions,
  }
}

function createDialog(message: string, title: string, options?: ConfirmOptions): Promise<'confirm'>
function createDialog(message: string, options?: ConfirmOptions): Promise<'confirm'>
function createDialog(
  message: string,
  titleOrOptions?: string | ConfirmOptions,
  options: ConfirmOptions = {}
): Promise<'confirm'> {
  return new Promise<'confirm'>((resolve, reject) => {
    const { title, options: resolvedOptions } = resolveArgs(message, titleOrOptions, options)
    const {
      callback,
      showClose,
      distinguishCancelAndClose,
      draggable: _draggable,
      ...dialogOptions
    } = resolvedOptions
    const mountNode = document.createElement('div')
    const Instance = createApp(MessageBoxConfirmDialog, {
      show: true,
      message,
      title,
      ...dialogOptions,
      showCloseButton: showClose ?? dialogOptions.showCloseButton,
      onClose: (type: string) => {
        const action: ConfirmAction =
          type === 'secondary' ? 'secondary' : normalizeAction(type, distinguishCancelAndClose)
        callback?.(action)
        if (action === 'confirm') {
          resolve(action)
        } else {
          reject(action)
        }
        Instance.unmount()
        document.body.removeChild(mountNode)
      },
    })

    document.body.appendChild(mountNode)
    Instance.mount(mountNode)
  })
}

export type {
  AlertMethod,
  AlertOptions,
  ConfirmMethod,
  ConfirmOptions,
  ConfirmAction,
  MessageType,
} from './types'
export default createDialog
