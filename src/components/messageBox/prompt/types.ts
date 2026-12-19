import type { MessageType } from '../confirm/types'

export declare type PromptAction = 'confirm' | 'cancel' | 'close'

export interface PromptResult<Action extends PromptAction = PromptAction> {
  checkbox: boolean
  value: string
  type: Action
  action: Action
}

export type PromptConfirmResult = PromptResult<'confirm'>

export interface PromptOptions {
  type?: MessageType
  danger?: boolean
  title?: string
  message?: string
  confirmButtonText?: string
  cancelButtonText?: string
  inputType?: 'text' | 'password'
  inputPlaceholder?: string
  inputDefault?: string
  inputValue?: string
  showPassword?: boolean
  checkbox?: boolean
  checkboxLabel?: string
  readonly defaultChecked?: boolean
  inputValidator?: (value: string) => boolean | string | Promise<boolean | string>
  beforeConfirm?: (value: string) => Promise<string | void>
  selectBasenameOnError?: boolean
  inputErrorMessage?: string
  initialInputErrorMessage?: string
  dangerouslyUseHTMLString?: boolean
  showClose?: boolean
  showCloseButton?: boolean
  closeOnClickModal?: boolean
  closeOnPressEscape?: boolean
  closeOnBack?: boolean
  distinguishCancelAndClose?: boolean
  draggable?: boolean
  callback?: (action: PromptAction, result: PromptResult) => void
}

export interface PromptMethod {
  (message: string, title: string, options?: PromptOptions): Promise<PromptConfirmResult>
  (message: string, options?: PromptOptions): Promise<PromptConfirmResult>
}

export type ConfirmResult = PromptResult
export type Props = PromptOptions
