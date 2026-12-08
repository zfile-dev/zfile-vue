import { ElMessage, type MessageOptions } from 'element-plus'
import IconCheckCircleSolid from '~icons/heroicons/check-circle-solid'
import IconExclamationTriangleSolid from '~icons/heroicons/exclamation-triangle-solid'
import IconXCircleSolid from '~icons/heroicons/x-circle-solid'
import IconInformationCircleSolid from '~icons/heroicons/information-circle-solid'

type ToastOptions = Partial<Omit<MessageOptions, 'message' | 'type' | 'icon' | 'customClass'>>

const TOAST_CLASS = 'zf-toast'

export function useToast() {
  const success = (message: string, opts: ToastOptions = {}) =>
    ElMessage({
      type: 'success',
      message,
      duration: 3000,
      ...opts,
      icon: IconCheckCircleSolid,
      customClass: TOAST_CLASS,
    })

  const warning = (message: string, opts: ToastOptions = {}) =>
    ElMessage({
      type: 'warning',
      message,
      duration: 4000,
      ...opts,
      icon: IconExclamationTriangleSolid,
      customClass: TOAST_CLASS,
    })

  const error = (message: string, opts: ToastOptions = {}) =>
    ElMessage({
      type: 'error',
      message,
      duration: 5000,
      showClose: true,
      ...opts,
      icon: IconXCircleSolid,
      customClass: TOAST_CLASS,
    })

  const info = (message: string, opts: ToastOptions = {}) =>
    ElMessage({
      type: 'info',
      message,
      duration: 3000,
      ...opts,
      icon: IconInformationCircleSolid,
      customClass: TOAST_CLASS,
    })

  return {
    success,
    warning,
    error,
    info,
    closeAll: () => ElMessage.closeAll(),
  }
}
