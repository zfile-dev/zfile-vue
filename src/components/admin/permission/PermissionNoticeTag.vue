<template>
  <el-popover v-if="links.length > 1" trigger="click" placement="top" :width="280">
    <template #reference>
      <button type="button" class="zf-permission-notice" aria-haspopup="dialog">
        <i-heroicons-exclamation-circle class="h-3.5 w-3.5" aria-hidden="true" />
        {{ notice.label }}
      </button>
    </template>
    <p class="text-xs leading-5 text-regular">{{ notice.tip }}</p>
    <ul class="zf-permission-notice__links">
      <li v-for="link in links" :key="link.href">
        <a :href="link.href" target="_blank" rel="noopener" class="zf-permission-notice__link">
          <span class="truncate">{{ link.text }}</span>
          <i-heroicons-arrow-top-right-on-square class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span class="sr-only">（在新标签页打开）</span>
        </a>
      </li>
    </ul>
  </el-popover>

  <el-tooltip v-else :content="notice.tip" placement="top">
    <a
      v-if="links.length === 1"
      :href="links[0].href"
      target="_blank"
      rel="noopener"
      class="zf-permission-notice zf-permission-notice--link"
    >
      <i-heroicons-exclamation-circle class="h-3.5 w-3.5" aria-hidden="true" />
      {{ notice.label }}
      <i-heroicons-arrow-top-right-on-square class="h-3 w-3" aria-hidden="true" />
      <span class="sr-only">：{{ notice.tip }}，在新标签页打开</span>
    </a>
    <span v-else class="zf-permission-notice" tabindex="0">
      <i-heroicons-exclamation-circle class="h-3.5 w-3.5" aria-hidden="true" />
      {{ notice.label }}
      <span class="sr-only">：{{ notice.tip }}</span>
    </span>
  </el-tooltip>
</template>

<script setup lang="ts">
import type { PermissionNotice } from '~/types/permission-selector'

const props = defineProps<{
  notice: PermissionNotice
}>()

const links = computed(() => props.notice.links ?? [])
</script>

<style scoped>
.zf-permission-notice {
  @apply ml-1.5 inline-flex shrink-0 cursor-help items-center gap-0.5 whitespace-nowrap rounded-zf-sm text-xs text-warning focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

button.zf-permission-notice,
.zf-permission-notice--link {
  @apply cursor-pointer hover:underline;
}

.zf-permission-notice__links {
  @apply mt-2 flex max-h-48 flex-col gap-0.5 overflow-y-auto;
}

.zf-permission-notice__link {
  @apply flex items-center justify-between gap-2 rounded-zf-sm px-2 py-1 text-sm text-zp hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}
</style>
