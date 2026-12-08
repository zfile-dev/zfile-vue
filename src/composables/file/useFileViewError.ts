export type FileViewErrorMode = 'storage-invalid' | 'folder-missing' | 'forbidden' | 'general'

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
