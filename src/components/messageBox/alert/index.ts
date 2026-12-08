import openConfirm from '../confirm'
import type { AlertOptions } from '../confirm/types'

const resolveArgs = (titleOrOptions?: string | AlertOptions, options: AlertOptions = {}) => {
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
    options: mergedOptions,
  }
}

function createDialog(message: string, title: string, options?: AlertOptions): Promise<'confirm'>
function createDialog(message: string, options?: AlertOptions): Promise<'confirm'>
function createDialog(
  message: string,
  titleOrOptions?: string | AlertOptions,
  options: AlertOptions = {}
): Promise<'confirm'> {
  const { title, options: resolvedOptions } = resolveArgs(titleOrOptions, options)

  return openConfirm(message, title, {
    showCancelButton: false,
    showClose: false,
    closeOnClickModal: true,
    closeOnPressEscape: true,
    ...resolvedOptions,
  })
}

export type { AlertMethod, AlertOptions } from '../confirm/types'
export default createDialog
