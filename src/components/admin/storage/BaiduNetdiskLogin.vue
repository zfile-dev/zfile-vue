<template>
  <div>
    <el-button type="primary" size="default" @click="generateQrCode(appKey, secretKey, proxyId)">
      扫码登录百度网盘
    </el-button>
    <div class="mt-2">
      <el-image v-if="qrCode && qrCodeStatus.status !== 'success'" class="w-40" :src="qrCode" />
    </div>

    <div class="text-sm text-secondary">
      <div v-if="qrCodeStatus.status === 'waiting'">
        {{ qrCodeStatus.msg }}
        <div v-if="userCode && verificationUrl">
          或浏览器打开
          <a class="link" target="_blank" :href="verificationUrl">{{ verificationUrl }}</a>
          输入 <b>{{ userCode }}</b>
        </div>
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
import useBaiduNetdiskUtil from '~/composables/admin/storage/utils/baidu-netdisk-util'
const { generateQrCode, qrCode, userCode, verificationUrl, qrCodeStatus } = useBaiduNetdiskUtil()

defineProps({
  appKey: {
    type: String,
    default: '',
  },
  secretKey: {
    type: String,
    default: '',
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
