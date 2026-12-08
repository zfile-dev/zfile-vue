import { computed, reactive, ref } from 'vue'

interface ManagedListDialogProps {
  visible: boolean
}

interface ManagedListDialogStatus {
  loading: boolean
  firstLoadCompleted: boolean
}

type ManagedListDialogEmit = (_event: 'update:visible', _value: boolean) => void

export const useManagedListDialog = (
  props: ManagedListDialogProps,
  emit: ManagedListDialogEmit
) => {
  const visibleProxy = computed({
    get: () => props.visible,
    set: (value: boolean) => emit('update:visible', value),
  })

  const status = reactive<ManagedListDialogStatus>({
    loading: false,
    firstLoadCompleted: false,
  })
  const total = ref(0)

  const handleStatusChange = (value?: Partial<ManagedListDialogStatus>) => {
    status.loading = value?.loading === true
    status.firstLoadCompleted = value?.firstLoadCompleted === true
  }

  const handleTotalChange = (value: number) => {
    total.value = Number(value)
  }

  return {
    visibleProxy,
    status,
    total,
    handleStatusChange,
    handleTotalChange,
  }
}
