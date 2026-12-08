import { createApp } from 'vue'
import MessageBoxPromptDialog from './MessageBoxPromptDialog.vue'
import { PromptConfirmResult, PromptOptions, PromptResult } from './types'
import { normalizeAction } from '../shared'

const resolveArgs = (
  message: string,
  titleOrOptions?: string | PromptOptions,
  options: PromptOptions = {}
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

function createDialog(
  message: string,
  title: string,
  options?: PromptOptions
): Promise<PromptConfirmResult>
function createDialog(message: string, options?: PromptOptions): Promise<PromptConfirmResult>
function createDialog(
  message: string,
  titleOrOptions?: string | PromptOptions,
  options: PromptOptions = {}
): Promise<PromptConfirmResult> {
  return new Promise<PromptConfirmResult>((resolve, reject) => {
    const { title, options: resolvedOptions } = resolveArgs(message, titleOrOptions, options)
    const {
      callback,
      inputValue,
      showClose,
      distinguishCancelAndClose,
      draggable: _draggable,
      ...dialogOptions
    } = resolvedOptions
    const mountNode = document.createElement('div')
    const Instance = createApp(MessageBoxPromptDialog, {
      show: true,
      message,
      title,
      ...dialogOptions,
      inputDefault: inputValue ?? dialogOptions.inputDefault,
      showCloseButton: showClose ?? dialogOptions.showCloseButton,
      onClose: (res: PromptResult) => {
        const action = normalizeAction(res.type, distinguishCancelAndClose)
        const normalizedResult: PromptResult = {
          ...res,
          type: action,
          action,
        }

        callback?.(action, normalizedResult)
        if (action === 'confirm') {
          resolve(normalizedResult as PromptConfirmResult)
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
  PromptMethod,
  PromptOptions,
  PromptResult,
  PromptConfirmResult,
  PromptAction,
} from './types'
export default createDialog
