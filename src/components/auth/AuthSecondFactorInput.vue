<template>
  <div
    class="zf-auth-otp relative mx-auto w-full min-w-0"
    :class="{ 'zf-auth-otp--page': mode === 'page' }"
  >
    <el-input-otp
      ref="input"
      v-model="code"
      class="zf-auth-otp__digits"
      :class="{
        'zf-login-otp': mode === 'dialog',
        'zf-auth-otp__digits--error': invalid && mode !== 'dialog',
        'zf-auth-otp__digits--verified': verified,
      }"
      aria-label="验证器动态码"
      :aria-busy="busy"
      :aria-invalid="invalid"
      :aria-describedby="invalid ? messageId : undefined"
      :length="6"
      inputmode="numeric"
      size="large"
      :disabled="busy || verified"
      :validate-event="false"
      :validator="isDigit"
      @finish="finish"
    />
    <div
      v-if="mode === 'page'"
      class="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-x-1 gap-y-1"
    >
      <div role="status" class="min-w-0 break-words text-[13px] leading-5 max-sm:text-xs">
        <span v-if="verified" class="flex items-center gap-2 font-medium text-success">
          <CheckIcon class="h-6 w-6" aria-hidden="true" />
          验证通过，正在登录
        </span>
        <span v-else-if="busy" class="flex items-center gap-2 font-medium text-zp">
          <span class="relative grid h-6 w-6 place-items-center" aria-hidden="true">
            <span class="zf-spinner zf-auth-otp__ring absolute inset-0"></span>
            <LockIcon class="h-3.5 w-3.5" />
          </span>
          正在验证动态码…
        </span>
        <span v-else-if="invalid" :id="messageId" class="flex items-center gap-1.5 text-danger">
          <AlertIcon class="h-4 w-4 shrink-0" aria-hidden="true" />
          {{ error }}
        </span>
      </div>
      <el-button
        link
        :type="busy ? 'default' : 'primary'"
        class="zf-auth-otp__back max-sm:text-xs"
        :disabled="busy && !verified"
        @click="emit('back')"
      >
        <ArrowLeftIcon
          v-if="!verified"
          class="mr-1 h-4 w-4 max-[360px]:hidden"
          aria-hidden="true"
        />
        {{ verified ? '立即返回' : '返回登录页' }}
      </el-button>
    </div>
    <div
      v-else-if="mode === 'dialog'"
      class="min-h-5 text-center text-[13px] leading-5 text-danger"
    >
      <p v-if="invalid" :id="messageId" role="alert" class="relative top-3">{{ error }}</p>
    </div>
    <p
      v-else-if="invalid"
      :id="messageId"
      role="alert"
      class="absolute left-0 top-full mt-1 text-xs leading-[18px] text-danger"
    >
      {{ error }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import type { InputOtpInstance } from 'element-plus'
import AlertIcon from '~icons/lucide/circle-alert'
import ArrowLeftIcon from '~icons/lucide/arrow-left'
import CheckIcon from '~icons/lucide/circle-check'
import LockIcon from '~icons/lucide/lock-keyhole'

const code = defineModel<string>({ required: true })
const props = defineProps<{
  busy: boolean
  error: string
  mode?: 'inline' | 'dialog' | 'page'
  autofocus?: boolean
  verified?: boolean
}>()
const emit = defineEmits<{ verify: [code: string]; back: [] }>()
const input = ref<InputOtpInstance>()
const messageId = useId()
const invalid = computed(() => !!props.error && !props.busy && !props.verified)
const isDigit = (value: string) => /^\d$/.test(value)

function finish(value: string) {
  if (props.mode !== 'page' && props.mode !== 'dialog') return
  if (!props.busy && !props.verified) emit('verify', value)
}

onMounted(() => {
  if (props.autofocus || props.mode === 'page' || invalid.value) input.value?.focus()
})

watch(
  () => props.busy,
  (busy) => {
    // 回车提交时，浏览器会保留最后一格自动全选的高亮。
    if (busy) input.value?.inputRefs.forEach((field) => field?.setSelectionRange(0, 0))
  }
)

watch(
  invalid,
  (value) => {
    if (value) input.value?.focus()
  },
  { flush: 'post' }
)
defineExpose({ focus: () => input.value?.focus() })
</script>

<style scoped>
.zf-auth-otp {
  --zf-otp-digit: 40px;
  --zf-otp-gap: 8px;
  --zf-otp-width: calc(6 * var(--zf-otp-digit) + 5 * var(--zf-otp-gap));
  max-width: var(--zf-otp-width);
  container-type: inline-size;
}

.zf-auth-otp--page {
  max-width: none;
}

.zf-auth-otp .zf-auth-otp__digits {
  display: grid;
  width: 100%;
  max-width: var(--zf-otp-width);
  margin-inline: auto;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  --el-input-otp-field-width: 100%;
  --el-input-otp-gap: clamp(4px, (100cqi - 6 * var(--zf-otp-digit)) / 5, var(--zf-otp-gap));
  --el-input-otp-size: min(var(--zf-otp-digit), (100cqi - 5 * var(--el-input-otp-gap)) / 6);
  --el-input-otp-font-size: 20px;
  --el-text-color-disabled: var(--el-text-color-regular);
  --el-border-radius-base: var(--zf-radius-md);
}

.zf-auth-otp .zf-login-otp {
  --el-text-color-disabled: var(--el-text-color-secondary);
}

@media (min-width: 640px) {
  .zf-auth-otp .zf-auth-otp__back {
    font-size: 13px;
    line-height: 20px;
  }
}

.zf-auth-otp__digits--error {
  --el-border-color: rgb(var(--zf-text-danger-rgb) / 0.5);
}

.zf-auth-otp .zf-auth-otp__digits--verified {
  --el-border-color: rgb(var(--zf-text-success-rgb) / 0.35);
  --el-text-color-disabled: rgb(var(--zf-text-success-rgb));
  --el-fill-color-light: var(--el-color-success-light-9);
}

.zf-auth-otp__back.is-disabled {
  --el-button-disabled-text-color: var(--el-text-color-secondary);
}

.zf-auth-otp__ring {
  border-color: rgb(var(--zf-text-zp-rgb) / 0.16);
  border-top-color: currentColor;
  animation-duration: 960ms;
}

@media (prefers-reduced-motion: no-preference) {
  .zf-auth-otp__digits--error {
    animation: zf-auth-otp-retry 245ms ease-in-out;
  }
}

@keyframes zf-auth-otp-retry {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-3px);
  }
  65% {
    transform: translateX(2px);
  }
}
</style>
