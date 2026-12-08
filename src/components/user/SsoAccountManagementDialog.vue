<template>
  <ZDialog
    v-model="visible"
    class="zf-dialog-max-w-95"
    size="md"
    :icon="LinkIcon"
    title="第三方账号"
    subtitle="绑定第三方账号后可使用对应身份提供商登录"
    :show-footer="false"
  >
    <div>
      <SsoAccountManager :active="visible" />
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
defineOptions({ name: 'SsoAccountManagementDialog' })

import ZDialog from '~/components/common/dialog/ZDialog.vue'
import LinkIcon from '~icons/heroicons/link'
import SsoAccountManager from '~/components/user/SsoAccountManager.vue'

const visible = ref(false)

const openDialog = () => {
  visible.value = true
}

const closeDialog = () => {
  visible.value = false
}

defineExpose({ openDialog, closeDialog })
</script>
