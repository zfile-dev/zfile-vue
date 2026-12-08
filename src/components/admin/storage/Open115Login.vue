<template>
  <div>
    <el-button @click="generateQrCode(appId, proxyId)"> 登录 115 账号 </el-button>
    <div class="mt-2">
      <el-image v-if="qrCode" class="w-40" :src="qrCode" />
    </div>

    <div class="text-sm text-secondary">
      <div v-if="qrCodeStatus.status === 'waiting'">请扫码</div>
      <div v-if="qrCodeStatus.status === 'scanning'">
        {{ qrCodeStatus.msg }}
      </div>
      <div v-if="qrCodeStatus.status === 'error'" class="text-danger">
        {{ qrCodeStatus.msg }}
      </div>
      <div v-if="qrCodeStatus.status === 'success'" class="text-success">
        {{ qrCodeStatus.msg }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import useOpen115Util from '~/composables/admin/storage/utils/open115-util'
const { generateQrCode, qrCode, qrCodeStatus } = useOpen115Util()

defineProps({
  appId: {
    type: String,
    required: true,
  },
  proxyId: {
    type: Number,
    default: undefined,
  },
})

const emit = defineEmits(['success'])

watch(qrCodeStatus, (newVal) => {
  if (newVal.status === 'success') {
    emit('success', newVal)
  }
})
</script>
