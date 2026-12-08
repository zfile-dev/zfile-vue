import type { CloseEmitter, FormRefLike } from '~/types/form'

interface CopyEntityDialogOptions<TForm extends object, TRow> {
  createForm: () => TForm
  fill: (_form: TForm, _row: TRow) => void
  submit: (_form: TForm) => Promise<unknown>
}

export default function createCopyEntityDialog<TForm extends object, TRow>(
  options: CopyEntityDialogOptions<TForm, TRow>
) {
  const formData = reactive(options.createForm()) as TForm
  const dialogVisible = ref(false)
  const saveLoading = ref(false)

  return function useCopyEntityDialog() {
    const toast = useToast()
    const formRef = ref<FormRefLike | null>(null)

    const openDialog = (row: TRow) => {
      dialogVisible.value = true
      options.fill(formData, row)
    }

    const closeDialog = () => {
      dialogVisible.value = false
    }

    const submitForm = (emit: CloseEmitter) => {
      const form = formRef.value
      if (!form) {
        return
      }
      saveLoading.value = true
      form.validate(async (valid) => {
        if (!valid) {
          saveLoading.value = false
          return
        }
        try {
          if ((await options.submit(formData)) === false) return
          toast.success('复制成功')
          dialogVisible.value = false
          emit('close')
        } finally {
          saveLoading.value = false
        }
      })
    }

    return { dialogVisible, saveLoading, formData, formRef, openDialog, closeDialog, submitForm }
  }
}
