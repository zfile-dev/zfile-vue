<template>
  <ZDialog
    v-model="visible"
    class="zf-dialog-max-w-95"
    size="sm"
    :icon="ShieldCheckIcon"
    title="双因素认证"
    subtitle="登录时需输入验证器动态码"
    :show-footer="false"
  >
    <div>
      <TwoFAManager :active="visible" />
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
defineOptions({ name: 'TwoFAManagementDialog' })

import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import TwoFAManager from '~/components/user/TwoFAManager.vue'

const visible = ref(false)

const openDialog = () => {
  visible.value = true
}

const closeDialog = () => {
  visible.value = false
}

defineExpose({
  openDialog,
  closeDialog,
})
</script>
