<template>
  <section class="min-w-0" aria-labelledby="sso-preview-title" :aria-busy="loading">
    <h2
      id="sso-preview-title"
      class="mb-4 flex items-center gap-2 text-base font-semibold text-primary"
    >
      <span
        class="zf-hue-tile zf-hue--violet flex h-8 w-8 items-center justify-center rounded-zf-md"
        ><EyeIcon class="h-4 w-4" aria-hidden="true" /></span
      >第三方登录入口预览
    </h2>
    <div class="rounded-zf-xl border border-zf-edge bg-zf-tile p-4 lg:p-6">
      <div
        class="rounded-zf-lg border border-border-light bg-surface px-4 py-7 shadow-zf-frame"
        aria-live="polite"
      >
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
              class="flex h-11 w-11 items-center justify-center rounded-zf-md border border-border-light bg-zf-tile shadow-sm"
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
    <p class="mt-3 text-sm leading-6 text-secondary">仅显示已启用的入口，顺序与列表一致。</p>
  </section>
</template>

<script setup lang="ts">
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import EyeIcon from '~icons/heroicons/eye'
import KeyIcon from '~icons/heroicons/key'

defineProps<{ items: SsoConfigItem[]; loading: boolean }>()
</script>
