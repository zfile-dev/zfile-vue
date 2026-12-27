import { getErrorCode, getErrorMessage, getErrorStatus } from '~/utils/http-error'

export type FileViewErrorMode =
  | 'storage-invalid'
  | 'folder-missing'
  | 'password-required'
  | 'forbidden'
  | 'general'

export function fileLoadErrorMode(error: unknown): FileViewErrorMode {
  const code = getErrorCode(error)
  const status = getErrorStatus(error)
  const message = getErrorMessage(error)
  const codes = constant.responseCode
  if (code === codes.REQUIRED_PASSWORD || code === codes.INVALID_PASSWORD)
    return 'password-required'
  if (
    status === 401 ||
    status === 403 ||
    code === codes.FORBIDDEN ||
    code === codes.UNAUTHORIZED ||
    code === codes.BIZ_FORBIDDEN ||
    code === codes.STORAGE_SOURCE_ILLEGAL_OPERATION ||
    code === codes.STORAGE_SOURCE_FILE_FORBIDDEN
  ) {
    return 'forbidden'
  }
  if (status === 404) return 'folder-missing'
  if (/未授权|无权限|无权访问|拒绝|forbidden|denied|unauthorized/i.test(message)) return 'forbidden'
  if (/不存在|找不到|未找到|not\s*found|no\s*such/i.test(message)) return 'folder-missing'
  return 'general'
}

export type FileViewErrorIcon = 'storage' | 'folder' | 'forbidden' | 'general'

export interface FileViewErrorAction {
  label: string
  variant?: 'primary' | 'default'
  /** 有子菜单时允许省略 handler。 */
  menu?: Array<{
    label: string
    description?: string
    handler: () => void
  }>
  handler?: () => void
}

export interface FileViewErrorState {
  mode: FileViewErrorMode
  icon: FileViewErrorIcon
  title: string
  description?: string
  detail?: string
  actions: FileViewErrorAction[]
}

const errorState = ref<FileViewErrorState | null>(null)

export default function useFileViewError() {
  const setError = (state: FileViewErrorState) => {
    errorState.value = state
  }

  const clearError = () => {
    errorState.value = null
  }

  const hasError = computed(() => errorState.value !== null)

  return {
    errorState,
    hasError,
    setError,
    clearError,
  }
}
