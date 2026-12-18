<template>
  <span
    v-for="item in providers.slice(0, 2)"
    :key="item.provider"
    class="inline-flex h-5 min-w-0 max-w-full items-center gap-1 rounded-zf-sm bg-zf-tile px-1.5 text-xs text-regular"
    :title="label(item)"
  >
    <ImageSourceIcon
      v-if="icons.get(item.provider)"
      :icon="icons.get(item.provider)!"
      :click-preview="false"
      :size="14"
      class="shrink-0"
    />
    <i-heroicons-link v-else class="h-3 w-3 shrink-0" aria-hidden="true" />
    <span class="max-w-32 truncate">{{ item.name || item.provider }}</span>
    <span v-if="!item.enabled" class="shrink-0 text-secondary">已停用</span>
  </span>
  <el-popover v-if="providers.length > 2" placement="bottom-start" trigger="click" :width="230">
    <template #reference>
      <button
        type="button"
        class="h-5 rounded-zf-sm bg-zf-tile px-1.5 text-xs text-zp hover:bg-zf-hover"
        :aria-label="'查看全部 ' + providers.length + ' 个单点登录绑定'"
      >
        +{{ providers.length - 2 }}
      </button>
    </template>
    <p class="mb-2 text-xs text-secondary">已绑定的登录方式</p>
    <div class="max-h-60 space-y-2 overflow-auto">
      <div v-for="item in providers" :key="item.provider" class="flex items-center gap-2">
        <ImageSourceIcon
          v-if="icons.get(item.provider)"
          :icon="icons.get(item.provider)!"
          :click-preview="false"
          :size="16"
          class="shrink-0"
        />
        <i-heroicons-link v-else class="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
        <span class="break-all text-sm">{{ label(item) }}</span>
      </div>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import type { UserSsoProvider } from '~/types/admin/user'

defineProps<{ providers: UserSsoProvider[]; icons: Map<string, string> }>()
const label = (item: UserSsoProvider) =>
  (item.name || item.provider) + (item.enabled ? '' : '（已停用）')
</script>
