<template>
  <ZDialog
    v-model="visible"
    class="zf-dialog-max-w-95"
    size="md"
    :icon="LinkIcon"
    title="OAuth2 / OIDC 账号"
    subtitle="绑定外部账号后，可使用对应的服务商登录"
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
