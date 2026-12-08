export type SelectFolderAction = 'cancel' | 'close' | 'confirm'

export interface SelectFolderCloseResult {
  value: string
  type: 'cancel' | 'close'
}

export interface SelectFolderController {
  setLoading: (loading: boolean) => void
  close: () => void
}

export interface SelectFolderConfirmResult {
  value: string
  type: 'confirm'
  controller: SelectFolderController
}

export type SelectFolderResult = SelectFolderConfirmResult | SelectFolderCloseResult
