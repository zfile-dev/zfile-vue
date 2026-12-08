import type { Ref } from 'vue'
import { type FormInstance } from 'element-plus'
import type { Router } from 'vue-router'
import { saveStorageSettingReq } from '~/api/admin/admin-storage'
import MessageBox from '~/components/messageBox/messageBox'
import type { StorageItem } from '../types'

interface UseStorageEditSubmitOptions {
  storageEditForm: Ref<FormInstance | undefined>
  storageItem: Ref<StorageItem>
  loading: Ref<boolean>
  isEditMode: Ref<boolean>
  router: Router
  handleValidationFailure: (invalidFields: Record<string, any>) => void
  onSaved: () => void
}

export const useStorageEditSubmit = ({
  storageEditForm,
  storageItem,
  loading,
  isEditMode,
  router,
  handleValidationFailure,
  onSaved,
}: UseStorageEditSubmitOptions) => {
  const toast = useToast()
  const submitForm = () => {
    storageEditForm.value?.validate((valid, invalidFields) => {
      if (valid) {
        loading.value = true
        saveStorageSettingReq(storageItem.value)
          .then((res: any) => {
            const saveResult = res.data
            const saveId =
              typeof saveResult === 'object' && saveResult !== null ? saveResult.id : saveResult
            const initializationInfo =
              typeof saveResult === 'object' && saveResult !== null
                ? saveResult.initializationInfo
                : null
            const wasEdit = isEditMode.value
            isEditMode.value = true
            // 保存后须复位重新授权标记，避免下次把回显的脱敏占位符作为真实令牌提交。
            storageItem.value.reauthorized = false
            onSaved()
            if (!wasEdit) {
              router.replace(`/admin/storage-edit/${saveId}`)
            }
            if (initializationInfo?.success === false) {
              MessageBox.confirm(
                `配置已保存，但存储源初始化失败：${initializationInfo.msg || '未知错误'}`,
                '存储源初始化失败',
                {
                  confirmButtonText: '继续编辑',
                  cancelButtonText: '返回存储源列表',
                  closeOnClickModal: false,
                  closeOnPressEscape: true,
                  distinguishCancelAndClose: true,
                  showClose: false,
                  type: 'warning',
                  callback: (action: string) => {
                    if (action === 'cancel') {
                      router.push('/admin/storage-list')
                    }
                  },
                }
              ).catch((error: unknown) => {
                if (error !== 'cancel' && error !== 'close')
                  console.error('关闭存储源保存提示失败', error)
              })
              return
            }

            if (wasEdit) {
              toast.success('保存成功')
              return
            }

            const saveMsg = '保存成功，是否前往用户管理配置权限？（未配置则无法访问该存储源）'
            MessageBox.confirm(saveMsg, '存储源已保存', {
              confirmButtonText: '前往用户管理设置',
              cancelButtonText: '返回存储源列表',
              closeOnClickModal: false,
              closeOnPressEscape: true,
              distinguishCancelAndClose: true,
              showClose: false,
              type: 'success',
              callback: (action: string) => {
                if (action === 'confirm') {
                  router.push('/admin/user-list')
                } else if (action === 'cancel') {
                  router.push('/admin/storage-list')
                }
              },
            }).catch((error: unknown) => {
              if (error !== 'cancel' && error !== 'close')
                console.error('关闭存储源保存提示失败', error)
            })
          })
          .finally(() => {
            loading.value = false
          })
      } else {
        handleValidationFailure(invalidFields || {})
      }
    })
  }

  return { submitForm }
}
