<template>
  <section class="flex min-w-0 flex-col xl:self-stretch" aria-labelledby="sso-preview-title">
    <h2
      id="sso-preview-title"
      class="mb-2 flex min-h-12 items-center gap-2 text-base font-semibold text-primary"
    >
      <span
        class="zf-hue-tile zf-hue--violet flex h-8 w-8 items-center justify-center rounded-zf-md"
        ><EyeIcon class="h-4 w-4" aria-hidden="true" /></span
      >登录页预览
      <span class="ml-auto text-xs font-normal text-secondary">已显示 {{ items.length }} 项</span>
    </h2>
    <div
      class="zf-sso-preview grid flex-1 place-items-center rounded-zf-xl border border-zf-edge bg-zf-tile p-4 lg:p-6"
    >
      <div
        class="w-full max-w-xs rounded-zf-lg bg-surface px-5 py-6 shadow-zf-card"
        aria-live="polite"
      >
        <div aria-hidden="true" class="mb-6 hidden space-y-3 xl:block">
          <img class="mx-auto mb-5 h-9 dark:hidden" :src="logo" alt="" />
          <img class="mx-auto mb-5 hidden h-9 dark:block" :src="logoDark" alt="" />
          <div class="zf-sso-preview__field"><i-heroicons-user class="h-4 w-4" />用户名或邮箱</div>
          <div class="zf-sso-preview__field">
            <i-heroicons-lock-closed class="h-4 w-4" />密码<i-heroicons-eye
              class="ml-auto h-4 w-4"
            />
          </div>
          <div class="rounded-zf-md bg-zp py-2 text-center text-sm font-medium text-on-zp">
            登录
          </div>
        </div>
        <template v-if="items.length">
          <div class="mb-3 flex items-center gap-2 text-xs text-secondary">
            <span class="h-px flex-1 bg-border-light"></span>其他方式登录<span
              class="h-px flex-1 bg-border-light"
            ></span>
          </div>
          <ul class="flex flex-wrap justify-center gap-3" aria-label="其他登录方式">
            <li
              v-for="item in items"
              :key="item.provider"
              :title="item.name || item.provider"
              class="flex h-11 w-11 items-center justify-center rounded-zf-md border border-border-light bg-zf-tile shadow-sm"
            >
              <SsoProviderIcon v-if="item.icon" :icon="item.icon" :size="24" aria-hidden="true" />
              <KeyIcon v-else class="h-6 w-6 text-secondary" aria-hidden="true" />
              <span class="sr-only">{{ item.name || item.provider }}</span>
            </li>
          </ul>
        </template>
        <p v-else class="text-center text-xs leading-5 text-secondary">
          开启登录方式后，这里会显示对应的入口。
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import SsoProviderIcon from './SsoProviderIcon.vue'
import logo from '~/assets/icons/zfile-horizontal.svg'
import logoDark from '~/assets/icons/zfile-horizontal-dark.svg'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import EyeIcon from '~icons/heroicons/eye'
import KeyIcon from '~icons/heroicons/key'

defineProps<{ items: SsoConfigItem[] }>()
</script>

<style scoped>
.zf-sso-preview {
  background-image: radial-gradient(var(--el-border-color-light) 1px, transparent 1px);
  background-size: 1rem 1rem;
}
.zf-sso-preview__field {
  @apply flex items-center gap-2 rounded-zf-md bg-zf-tile px-3 py-2.5 text-xs text-secondary;
}
</style>
