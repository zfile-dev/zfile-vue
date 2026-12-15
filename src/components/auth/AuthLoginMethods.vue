<template>
  <div class="zf-auth-method">
    <div v-if="!selected" ref="chooserRef" class="zf-auth-method__choices">
      <button
        v-for="method in methods"
        :key="method.name"
        type="button"
        :data-login-method="method.name"
        class="zf-auth-method__card"
        :disabled="passkeyLoading || (method.name === 'passkey' && locked)"
        :aria-busy="method.name === 'passkey' && passkeyLoading"
        @click="choose(method.name)"
      >
        <span class="zf-auth-method__icon" aria-hidden="true">
          <component :is="method.icon" />
        </span>
        <span class="zf-auth-method__copy">
          <strong>{{ method.title }}</strong>
          <span>{{ method.description }}</span>
        </span>
        <ChevronRightIcon
          v-if="method.name !== 'passkey'"
          class="zf-auth-method__chevron"
          aria-hidden="true"
        />
      </button>
    </div>

    <div v-else class="zf-auth-method__form">
      <button v-if="hasChoices" type="button" class="zf-auth-method__back" @click="backToChoices">
        <ArrowLeftIcon aria-hidden="true" />
        选择其他登录方式
      </button>
      <div ref="credentialsRef" class="zf-auth-method__credentials">
        <slot name="credentials" />
      </div>
      <slot name="checks" />
      <slot name="preferences" />
      <slot name="submit" />
    </div>

    <slot name="status" />
    <slot v-if="!selected || !hasChoices" name="alternatives" />
    <slot name="register" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, type Component } from 'vue'
import ArrowLeftIcon from '~icons/heroicons/arrow-left'
import ChevronRightIcon from '~icons/heroicons/chevron-right'
import EnvelopeIcon from '~icons/heroicons/envelope'
import KeyIcon from '~icons/heroicons/key'

import FingerPrintIcon from '~icons/heroicons/finger-print'
import BuildingOfficeIcon from '~icons/heroicons/building-office'
import type { LoginFormMethod } from '~/types/auth'

const props = defineProps<{
  selected: LoginFormMethod | null
  passwordEnabled: boolean
  emailEnabled: boolean
  externalLabel?: string | null
  passkeyEnabled: boolean
  passkeyLoading: boolean
  locked: boolean
}>()
const emit = defineEmits<{ choose: [method: LoginFormMethod | null]; passkey: [] }>()
const chooserRef = ref<HTMLElement>()
const credentialsRef = ref<HTMLElement>()
type Choice = {
  name: LoginFormMethod | 'passkey'
  title: string
  description: string
  icon: Component
}
const methods = computed(() => {
  const choices: Choice[] = []
  if (props.passwordEnabled)
    choices.push({
      name: 'password',
      title: '密码登录',
      description: '使用本地账号的用户名或邮箱和密码登录。',
      icon: KeyIcon,
    })
  if (props.emailEnabled)
    choices.push({
      name: 'email',
      title: '邮箱验证码登录',
      description: '用已验证的邮箱接收一次性验证码。',
      icon: EnvelopeIcon,
    })
  if (props.externalLabel)
    choices.push({
      name: 'external',
      title: props.externalLabel,
      description: '使用组织分配的账号和密码登录。',
      icon: BuildingOfficeIcon,
    })
  if (props.passkeyEnabled)
    choices.push({
      name: 'passkey',
      title: '使用 Passkey 登录',
      description: '使用已绑定的通行密钥验证身份。',
      icon: FingerPrintIcon,
    })
  return choices
})
const hasChoices = computed(() => methods.value.length > 1)

async function choose(method: Choice['name']) {
  if (method === 'passkey') {
    emit('passkey')
    return
  }
  emit('choose', method)
  await nextTick()
  credentialsRef.value?.querySelector('input')?.focus()
}

async function backToChoices() {
  const method = props.selected
  emit('choose', null)
  await nextTick()
  chooserRef.value?.querySelector<HTMLButtonElement>(`[data-login-method="${method}"]`)?.focus()
}
</script>

<style scoped>
.zf-auth-method,
.zf-auth-method__form,
.zf-auth-method__credentials,
.zf-auth-method__choices {
  @apply grid min-w-0 gap-3;
}
.zf-auth-method__card {
  @apply flex w-full items-center gap-3 rounded-zf-lg border border-border bg-surface px-4 py-3 text-left text-primary transition-colors hover:border-zp hover:bg-zp/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}
.zf-auth-method__icon {
  @apply flex h-10 w-10 shrink-0 items-center justify-center rounded-zf-md bg-zf-tile text-secondary;
}
.zf-auth-method__card:first-child .zf-auth-method__icon {
  @apply bg-zp/10 text-zp;
}
.zf-auth-method__icon svg {
  @apply h-5 w-5;
}
.zf-auth-method__copy {
  @apply grid min-w-0 gap-0.5;
}
.zf-auth-method__copy strong {
  @apply text-sm font-semibold;
}
.zf-auth-method__copy > span {
  @apply text-xs leading-5 text-secondary;
}
.zf-auth-method__chevron {
  @apply ml-auto h-4 w-4 shrink-0 text-secondary;
}
.zf-auth-method__back {
  @apply inline-flex items-center gap-1.5 justify-self-start rounded-zf-sm text-sm font-medium text-zp hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}
.zf-auth-method__back svg {
  @apply h-4 w-4;
}
</style>
