export type MessageBoxAction = 'confirm' | 'cancel' | 'close'

export const DIALOG_LEAVE_DURATION_MS = 200

export const normalizeAction = (
  type: string,
  distinguishCancelAndClose?: boolean
): MessageBoxAction => {
  if (type === 'confirm') {
    return 'confirm'
  }

  if (distinguishCancelAndClose) {
    return type === 'cancel' ? 'cancel' : 'close'
  }

  return 'cancel'
}
