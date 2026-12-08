import openAlert from './alert/index'
import openPrompt from './prompt/index'
import openConfirm from './confirm/index'
import type {
  AlertMethod,
  AlertOptions,
  ConfirmAction,
  ConfirmMethod,
  ConfirmOptions,
  MessageType,
} from './confirm'
import type {
  PromptAction,
  PromptConfirmResult,
  PromptMethod,
  PromptOptions,
  PromptResult,
} from './prompt'

export interface MessageBoxApi {
  alert: AlertMethod
  prompt: PromptMethod
  confirm: ConfirmMethod
}

const MessageBox: MessageBoxApi = {
  alert: openAlert,
  prompt: openPrompt,
  confirm: openConfirm,
}

export type {
  AlertMethod,
  AlertOptions,
  ConfirmAction,
  ConfirmMethod,
  ConfirmOptions,
  MessageType,
  PromptAction,
  PromptConfirmResult,
  PromptMethod,
  PromptOptions,
  PromptResult,
}
export default MessageBox
