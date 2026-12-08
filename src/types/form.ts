export interface FormFieldError {
  message?: string
}

export type FormFields = Record<string, FormFieldError[]>

export interface FormRefLike {
  validate: (_callback: (_valid: boolean, _fields?: FormFields) => void) => void
}

export type CloseEmitter = (_event: 'close') => void
