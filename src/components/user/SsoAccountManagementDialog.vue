<template>
  <AccountVerificationPanel
    v-model="visible"
    :verification="manager?.verification"
    size="md"
    :icon="LinkIcon"
    title="OAuth2 / OIDC 账号"
    subtitle="绑定外部账号后，可使用对应的服务商登录"
  >
    <SsoAccountManager ref="manager" :active="visible" />
  </AccountVerificationPanel>
</template>

<script setup lang="ts">
defineOptions({ name: 'SsoAccountManagementDialog' })

import AccountVerificationPanel from './AccountVerificationPanel.vue'
import LinkIcon from '~icons/heroicons/link'
import SsoAccountManager from '~/components/user/SsoAccountManager.vue'

const visible = ref(false)
const manager = useTemplateRef<InstanceType<typeof SsoAccountManager>>('manager')

const openDialog = () => {
  visible.value = true
}

const closeDialog = () => {
  visible.value = false
}

defineExpose({ openDialog, closeDialog })
</script>
