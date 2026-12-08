export declare type MessageType = '' | 'success' | 'warning' | 'info' | 'error'
export declare type ConfirmAction = 'confirm' | 'secondary' | 'cancel' | 'close'

export interface ConfirmOptions {
  type?: MessageType
  danger?: boolean
  title?: string
  message?: string
  confirmButtonText?: string
  cancelButtonText?: string
  secondaryButtonText?: string
  dangerouslyUseHTMLString?: boolean
  showCancelButton?: boolean
  showCloseButton?: boolean
  showClose?: boolean
  closeOnClickModal?: boolean
  closeOnPressEscape?: boolean
  closeOnBack?: boolean
  confirmOnPressEnter?: boolean
  distinguishCancelAndClose?: boolean
  draggable?: boolean
  callback?: (action: ConfirmAction) => void
}

export interface ConfirmMethod {
  (message: string, title: string, options?: ConfirmOptions): Promise<'confirm'>
  (message: string, options?: ConfirmOptions): Promise<'confirm'>
}

export type AlertOptions = ConfirmOptions

export interface AlertMethod {
  (message: string, title: string, options?: AlertOptions): Promise<'confirm'>
  (message: string, options?: AlertOptions): Promise<'confirm'>
}

export type Props = ConfirmOptions
