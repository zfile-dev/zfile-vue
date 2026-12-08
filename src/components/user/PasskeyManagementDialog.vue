<template>
  <ZDialog
    v-model="visible"
    class="zf-dialog-max-w-95"
    size="md"
    :icon="FingerPrintIcon"
    title="我的 Passkey"
    subtitle="使用设备指纹、面容或安全密钥免密登录"
    :show-footer="false"
  >
    <div>
      <PasskeyManager :enabled="enabled" :active="visible" />
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
defineOptions({ name: 'PasskeyManagementDialog' })

import ZDialog from '~/components/common/dialog/ZDialog.vue'
import FingerPrintIcon from '~icons/heroicons/finger-print'
import PasskeyManager from '~/components/user/PasskeyManager.vue'

defineProps({
  enabled: {
    type: Boolean,
    default: true,
  },
})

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
