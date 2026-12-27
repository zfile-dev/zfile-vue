<template>
  <ZDialog
    v-model="visible"
    :title="title"
    width="336px"
    dialog-class="zf-dialog-centered-title"
    :hidden-close-btn="feedback !== undefined"
    align-center
    :auto-full-screen="false"
    :show-footer="false"
    :before-close="beforeClose"
    @opened="input?.focus()"
  >
    <template #header>
      <div class="min-w-0 px-4 pb-[5px] pt-3 md:pb-[9px] md:pt-6">
        <ZIllustration name="auth" class="zf-login-otp__illustration mx-auto mb-4" />
        <h2 class="text-[22px] font-semibold leading-[30px] tracking-tight">{{ title }}</h2>
        <div
          role="status"
          class="mt-[7px] text-[13px] leading-[21px] text-secondary md:text-sm md:leading-[21px]"
        >
          <span v-if="feedback === 'verifying'" class="font-medium text-zp">正在验证动态码…</span>
          <span v-else-if="feedback === 'verified'" class="font-medium text-success">验证通过</span>
          <template v-else>请输入验证器中的 6 位动态码。</template>
        </div>
      </div>
      <Transition
        enter-active-class="transition-[opacity,transform] duration-150 ease-out"
        enter-from-class="opacity-0 motion-safe:scale-90"
      >
        <span v-if="feedback" class="zf-login-otp__status" aria-hidden="true">
          <template v-if="feedback === 'verifying'">
            <span class="zf-spinner zf-login-otp__ring"></span>
            <LockIcon class="h-4 w-4" />
          </template>
          <span
            v-else
            class="grid h-full w-full place-items-center rounded-full border-2 border-success bg-success-soft text-success"
          >
            <CheckIcon class="h-5 w-5" />
          </span>
        </span>
      </Transition>
    </template>

    <AuthSecondFactorInput
      ref="input"
      v-model="digits"
      mode="dialog"
      :busy="busy"
      :error="error"
      @verify="verify"
    />
  </ZDialog>
</template>

<script setup lang="ts">
import CheckIcon from '~icons/lucide/check'
import LockIcon from '~icons/lucide/lock-keyhole'
import ZIllustration from '~/components/ZIllustration.vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import AuthSecondFactorInput from './AuthSecondFactorInput.vue'

const title = '双因素认证'
const visible = defineModel<boolean>({ required: true })
const props = defineProps<{
  busy: boolean
  error: string
  feedback?: 'verifying' | 'verified'
}>()
const emit = defineEmits<{ verify: [code: string] }>()
const input = useTemplateRef<InstanceType<typeof AuthSecondFactorInput>>('input')
const digits = ref('')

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
@media (max-width: 767px) {
  .zf-login-otp__illustration.zf-illustration {
    width: 120px;
    height: 100px;
  }
}

.zf-login-otp__status {
  @apply pointer-events-none absolute grid h-8 w-8 place-items-center text-zp;
  top: var(--zf-dialog-action-inset);
  right: var(--zf-dialog-action-inset);
}

.zf-login-otp__ring {
  @apply absolute inset-px;
  border-color: rgb(var(--zf-text-zp-rgb) / 0.16);
  border-top-color: currentColor;
  animation-duration: 960ms;
}
</style>
