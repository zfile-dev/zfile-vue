<template>
  <ZDialog
    v-model="visible"
    :auto-full-screen="false"
    :form-data="shareConfigForm"
    :form-loading="loadLoading"
    title="分享设置"
    class="zf-dialog-max-w-95"
    dialog-class="zf-share-expire-config-dialog"
    size="sm"
    align-center
    close-on-back
    :loading="loadLoading"
  >
    <div class="share-expire-config">
      <div class="share-expire-config__switch-row">
        <div>
          <div class="share-expire-config__label">分享允许匿名访问</div>
          <div class="el-form-item-tips">
            关闭后，未登录的访客打开分享会先跳转到登录页，登录后自动返回分享页；已登录用户直接访问。
          </div>
        </div>
        <el-switch v-model="shareConfigForm.shareAllowAnonymous" aria-label="分享允许匿名访问" />
      </div>

      <div class="share-expire-config__label">分享有效期可选项</div>
      <div class="share-expire-config__editor">
        <ExpireOptionEditor
          v-model="shareConfigForm.shareExpireOptions"
          value-mode="minutes"
          allow-custom-date
          aria-label="分享有效期可选项"
        />

        <div class="el-form-item-tips">
          单位最小为分钟，列表第一个即为默认有效期；支持拖拽调整顺序。
        </div>
      </div>
    </div>

    <template #footer="{ close }">
      <el-button @click="close">取消</el-button>
      <el-button type="primary" :loading="saveLoading" :disabled="loadLoading" @click="handleSave">
        保存
      </el-button>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import { loadShareConfigReq, updateShareConfigReq } from '~/api/admin/admin-setting'

const toast = useToast()

const visible = ref(false)
const loadLoading = ref(false)
const saveLoading = ref(false)
const shareConfigForm = ref({
  shareExpireOptions: [] as number[],
  shareAllowAnonymous: true,
})

const openDialog = async () => {
  visible.value = true
  loadLoading.value = true
  try {
    const res = await loadShareConfigReq()
    shareConfigForm.value = {
      shareExpireOptions: [...res.data.shareExpireOptions],
      shareAllowAnonymous: res.data.shareAllowAnonymous !== false,
    }
  } catch (error) {
    visible.value = false
    console.error('加载分享设置失败', error)
  } finally {
    loadLoading.value = false
  }
}

const handleSave = async () => {
  const options = shareConfigForm.value.shareExpireOptions
  if (!options.length) {
    toast.error('请至少添加一个有效期可选项')
    return
  }
  if (!options.some((minutes) => minutes !== -2)) {
    toast.error('请至少添加一个非自定义的有效期可选项')
    return
  }
  if (options[0] === -2) {
    toast.error('第一个选项不能为自定义日期（它将作为默认有效期），请拖动调整顺序')
    return
  }

  const shareExpireDefault = options[0]

  saveLoading.value = true
  try {
    await updateShareConfigReq({
      shareExpireOptions: options,
      shareExpireDefault,
      shareAllowAnonymous: shareConfigForm.value.shareAllowAnonymous,
    })
    toast.success('保存成功')
    visible.value = false
  } finally {
    saveLoading.value = false
  }
}

defineExpose({
  openDialog,
})
</script>

<style scoped>
.share-expire-config__switch-row {
  @apply mb-5 flex items-start justify-between gap-5;
}

.share-expire-config__label {
  @apply mb-2 text-sm font-medium text-primary;
}

.share-expire-config__editor {
  @apply w-full;
}
</style>
