import { copyStorageReq } from '~/api/admin/admin-storage'
import createCopyEntityDialog from '~/composables/admin/copy-entity-dialog'
import { createStorageKeyRule } from '~/composables/admin/storage/storage-key-rule'

interface StorageCopyFormData {
  toName: string
  toKey: string
  fromId: number | string | null
}

interface StorageRow {
  id: number | string
  key?: string
  name?: string
}

const rules = {
  toName: [{ required: true, message: '请输入新存储源名称', trigger: 'blur' }],
  toKey: [
    { required: true, message: '请输入新存储源别名', trigger: 'blur' },
    createStorageKeyRule(),
  ],
}

const useCopyDialog = createCopyEntityDialog<StorageCopyFormData, StorageRow>({
  createForm: () => ({ toName: '', toKey: '', fromId: null }),
  fill: (form, row) => {
    form.fromId = row.id
    form.toKey = row.key || ''
    form.toName = row.name || ''
  },
  submit: (form) => copyStorageReq(form),
})

export default function useStorageCopy() {
  const { formRef: storageCopyFormRef, ...dialog } = useCopyDialog()
  return { ...dialog, rules, storageCopyFormRef }
}
