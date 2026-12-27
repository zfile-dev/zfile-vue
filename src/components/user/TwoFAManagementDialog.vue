<template>
  <AccountVerificationPanel
    v-model="visible"
    :verification="manager?.verification"
    size="sm"
    :icon="ShieldCheckIcon"
    title="双因素认证"
    subtitle="登录时需输入验证器动态码"
  >
    <TwoFAManager ref="manager" :active="visible" />
  </AccountVerificationPanel>
</template>

<script setup lang="ts">
defineOptions({ name: 'TwoFAManagementDialog' })

import AccountVerificationPanel from './AccountVerificationPanel.vue'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import TwoFAManager from '~/components/user/TwoFAManager.vue'

const visible = ref(false)
const manager = useTemplateRef<InstanceType<typeof TwoFAManager>>('manager')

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
