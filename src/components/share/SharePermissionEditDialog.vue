<template>
  <ZDialog
    v-model="visible"
    :form-data="permission"
    :title="title"
    :subtitle="subtitle"
    class="zf-dialog-max-w-95"
    size="md"
    align-center
    close-on-back
  >
    <div class="zf-share-permission-edit__head">
      <span class="zf-dialog-form__label mb-0">访问权限</span>
      <SharePermissionSummary :permission="permission" />
    </div>
    <SharePermissionFields v-model="permission" />
    <p class="zf-share-permission-edit__tips">
      权限不能超出分享创建者在该存储源当前拥有的权限，超出时不会保存。
    </p>

    <template #footer="{ close }">
      <el-button @click="close">取消</el-button>
      <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import SharePermissionFields from '~/components/share/SharePermissionFields.vue'
import SharePermissionSummary from '~/components/share/SharePermissionSummary.vue'
import {
  batchUpdateAdminSharePermissionReq,
  updateAdminSharePermissionReq,
} from '~/api/admin/admin-share'
import type { SharePermission } from '~/types/share'
import { createBrowseOnlySharePermission } from '~/utils/share-permission'

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()

const visible = ref(false)
const saving = ref(false)
const shareKeys = ref<string[]>([])
const permission = ref<SharePermission>(createBrowseOnlySharePermission())

const title = computed(() => (shareKeys.value.length > 1 ? '批量修改分享权限' : '修改分享权限'))
const subtitle = computed(() =>
  shareKeys.value.length > 1 ? `将选中的 ${shareKeys.value.length} 条分享设为相同权限` : ''
)

const openDialog = (keys: string[], initial?: Partial<SharePermission> | null) => {
  shareKeys.value = keys
  permission.value = { ...createBrowseOnlySharePermission(), ...(initial || {}) }
  visible.value = true
}

const handleSave = async () => {
  saving.value = true
  try {
    if (shareKeys.value.length === 1) {
      await updateAdminSharePermissionReq(shareKeys.value[0], { ...permission.value })
    } else {
      await batchUpdateAdminSharePermissionReq({
        shareKeys: [...shareKeys.value],
        permission: { ...permission.value },
      })
    }
    toast.success('分享权限已更新')
    visible.value = false
    emit('saved')
  } finally {
    saving.value = false
  }
}

defineExpose({
  openDialog,
})
</script>

<style scoped>
.zf-share-permission-edit__head {
  @apply mb-2 flex flex-wrap items-baseline justify-between gap-x-3;
}

.zf-share-permission-edit__tips {
  @apply mb-0 mt-3 text-xs text-placeholder;
}
</style>
