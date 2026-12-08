<template>
  <section
    class="min-w-0 rounded-zf-xl border border-zf-edge bg-surface shadow-zf-card"
    aria-labelledby="sso-preview-title"
    :aria-busy="loading"
  >
    <h2
      id="sso-preview-title"
      class="flex min-h-14 items-center gap-2 border-b border-border-light px-4 py-3 text-base font-semibold text-primary"
    >
      <EyeIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
      登录页预览
    </h2>
    <div class="mx-auto max-w-sm px-5 py-5 sm:px-8">
      <div aria-hidden="true">
        <h3 class="mb-4 text-xl font-semibold text-primary">欢迎回来</h3>
        <div class="mb-1 text-xs font-medium text-regular">账号</div>
        <div class="zf-admin-sso-preview__field">请输入用户名或邮箱</div>
        <div class="mb-1 text-xs font-medium text-regular">密码</div>
        <div class="zf-admin-sso-preview__field">请输入密码</div>
        <div class="mb-3 flex items-center gap-1.5 text-xs text-secondary">
          <span class="h-3 w-3 rounded-sm border border-border-dark"></span>记住密码
        </div>
        <div class="rounded-zf-md bg-zp py-2 text-center text-sm font-semibold text-on-zp">
          登录
        </div>
      </div>
      <div class="mt-5" aria-live="polite">
        <div
          v-if="loading"
          class="mx-auto h-8 w-20 animate-pulse rounded-zf-md bg-zf-tile"
          aria-label="正在加载入口"
        ></div>
        <template v-else-if="items.length">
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
              class="flex h-10 w-10 items-center justify-center rounded-zf-md border border-border-light bg-zf-tile shadow-sm"
            >
              <ImageSourceIcon
                v-if="item.icon"
                :icon="item.icon"
                :click-preview="false"
                :size="24"
                :class="{ 'dark:invert': item.provider.toLowerCase() === 'github' }"
                aria-hidden="true"
              />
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
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import EyeIcon from '~icons/heroicons/eye'
import KeyIcon from '~icons/heroicons/key'

defineProps<{ items: SsoConfigItem[]; loading: boolean }>()
</script>

<style scoped>
.zf-admin-sso-preview__field {
  @apply mb-3 rounded-zf-md border border-border px-3 py-2 text-xs text-secondary;
}
</style>
