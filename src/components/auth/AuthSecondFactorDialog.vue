<template>
  <ZDialog
    v-model="visible"
    title="双因素认证"
    subtitle="请输入验证器中的 6 位动态码。"
    size="xs"
    align-center
    :auto-full-screen="false"
    :show-footer="false"
    :before-close="beforeClose"
    @opened="input?.focus()"
  >
    <el-input-otp
      ref="input"
      v-model="digits"
      class="zf-login-otp"
      aria-label="验证器动态码"
      :length="6"
      inputmode="numeric"
      size="large"
      :disabled="busy"
      :validator="isDigit"
      @finish="verify"
    />
    <p v-if="error" role="alert" class="mt-2 text-sm text-danger">{{ error }}</p>
  </ZDialog>
</template>
<script setup lang="ts">
import type { InputOtpInstance } from 'element-plus'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
const visible = defineModel<boolean>({ required: true })
const props = defineProps<{ busy: boolean; error: string }>()
const emit = defineEmits<{ verify: [code: string] }>()
const input = ref<InputOtpInstance>()
const digits = ref('')
const isDigit = (digit: string) => /^\d$/.test(digit)
function beforeClose(done: () => void) {
  if (!props.busy) done()
}
function verify(code: string) {
  if (visible.value && !props.busy) emit('verify', code)
}
watch(visible, () => {
  digits.value = ''
})
watch(
  () => props.busy,
  async (busy) => {
    if (!busy && visible.value) {
      digits.value = ''
      await nextTick()
      input.value?.focus()
    }
  }
)
</script>
<style scoped>
.el-input-otp.zf-login-otp {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  --el-input-otp-field-width: 100%;
  --el-input-otp-gap: clamp(5px, 1vw, 10px);
  --el-input-otp-size: clamp(40px, 10vw, 52px);
  --el-input-otp-font-size: 22px;
}
</style>
