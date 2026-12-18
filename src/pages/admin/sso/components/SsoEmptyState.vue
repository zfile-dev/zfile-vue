<template>
  <div class="sso-empty" data-testid="sso-empty-state">
    <ZIllustration name="account-binding" />
    <h3 class="mt-4 text-base font-semibold text-primary">还没有登录方式</h3>
    <p class="mt-1.5 max-w-xl text-sm leading-6 text-secondary">
      选择服务商并填写凭据。创建后，登录页会显示对应入口。
    </p>

    <div class="sso-empty__grid">
      <button
        v-for="template in templates"
        :key="template.provider"
        type="button"
        class="sso-empty__card"
        :data-testid="`sso-empty-${template.provider}`"
        @click="emit('select', template.provider)"
      >
        <span class="sso-empty__logo">
          <SsoProviderIcon :icon="template.icon" :size="22" />
        </span>
        <span class="break-words text-sm font-medium text-primary">{{ template.name }}</span>
      </button>
      <button
        type="button"
        class="sso-empty__card"
        data-testid="sso-empty-custom"
        @click="emit('select', 'custom')"
      >
        <span class="sso-empty__logo text-placeholder">
          <KeyIcon class="h-5 w-5" aria-hidden="true" />
        </span>
        <span class="min-w-0">
          <span class="block break-words text-sm font-medium text-primary"
            >自定义 OIDC / OAuth2</span
          >
          <span class="block text-xs text-secondary">
            Keycloak、Authentik、Casdoor 等标准身份服务
          </span>
        </span>
      </button>
    </div>

    <ol class="sso-empty__steps">
      <li><span>1</span>把回调地址填到服务商</li>
      <li><span>2</span>填写应用凭据并创建</li>
      <li><span>3</span>测试授权，确认取到的用户信息</li>
    </ol>
  </div>
</template>

<script setup lang="ts">
import SsoProviderIcon from './SsoProviderIcon.vue'
import type { SsoTemplateOption } from '../types'
import ZIllustration from '~/components/ZIllustration.vue'
import KeyIcon from '~icons/heroicons/key'

defineProps<{
  templates: SsoTemplateOption[]
}>()

const emit = defineEmits<{
  (_e: 'select', _provider: string): void
}>()
</script>

<style scoped>
.sso-empty {
  @apply flex flex-col items-center px-4 py-8 text-center;
}

.sso-empty__grid {
  @apply mt-7 grid w-full max-w-3xl grid-cols-1 gap-2.5;
}

@media (min-width: 420px) {
  .sso-empty__grid {
    @apply grid-cols-2;
  }
}

.sso-empty__card {
  @apply flex min-h-14 min-w-0 items-center gap-2.5 rounded-zf-lg border border-border bg-surface px-3 text-left transition-colors hover:border-zp/40 hover:bg-zp/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.sso-empty__card:last-child {
  @apply col-span-full;
}

.sso-empty__logo {
  @apply flex h-8 w-8 shrink-0 items-center justify-center;
}

.sso-empty__steps {
  @apply mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-secondary;
}

.sso-empty__steps li {
  @apply inline-flex items-center gap-1.5;
}

.sso-empty__steps span {
  @apply flex h-5 w-5 items-center justify-center rounded-full border border-border bg-zf-tile text-xs font-semibold text-regular;
}
</style>
