const visible = ref(false)

export interface BatchOperatorResultItem {
  success: boolean
  path: string
  name: string
  message?: string
  code?: string
  passwordPath?: string
  type: Extract<FileItemType, 'FILE' | 'FOLDER'>
}

const operatorResultList = ref<BatchOperatorResultItem[]>([])
const operationLabel = ref('')

export default function useBatchOperatorResult() {
  const open = (list: BatchOperatorResultItem[], operation: string) => {
    if (list.length > 0) {
      operatorResultList.value = list
      operationLabel.value = operation
      visible.value = true
    }
  }

  return {
    open,
    visible,
    operatorResultList,
    operationLabel,
  }
}
