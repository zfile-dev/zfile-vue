interface HttpErrorPayload {
  msg?: string
  code?: string | number
}

interface HttpErrorLike {
  data?: HttpErrorPayload | null
  response?: { status?: number; data?: HttpErrorPayload | null } | null
  status?: number
  message?: string
}

const asHttpError = (error: unknown): HttpErrorLike | undefined =>
  error && typeof error === 'object' ? (error as HttpErrorLike) : undefined

export const getErrorPayload = (error: unknown): HttpErrorPayload => {
  const err = asHttpError(error)
  return err?.response?.data || err?.data || {}
}

export const getErrorCode = (error: unknown): string => {
  const err = asHttpError(error)
  const code = err?.response?.data?.code ?? err?.data?.code
  return code === undefined || code === null ? '' : String(code)
}

export const getErrorStatus = (error: unknown) => {
  const err = asHttpError(error)
  return err?.response?.status ?? err?.status
}

export const getErrorMessage = (error: unknown, fallback = ''): string => {
  const err = asHttpError(error)
  return err?.response?.data?.msg || err?.data?.msg || err?.message || fallback
}
