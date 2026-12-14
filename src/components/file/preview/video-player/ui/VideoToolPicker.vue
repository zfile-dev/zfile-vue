<template>
  <div class="zf-video-tools">
    <div class="zf-video-tools__head">
      <p class="text-sm font-semibold text-primary">{{ title }}</p>
      <button
        v-if="closable"
        type="button"
        class="zf-btn-action zf-video-tools__close"
        aria-label="关闭"
        @click="emit('close')"
      >
        <i-material-symbols-close-rounded />
      </button>
    </div>

    <div class="zf-video-tools__grid">
      <button
        v-for="tool in tools"
        :key="tool.key"
        type="button"
        class="zf-btn-action zf-video-tools__item"
        :data-testid="`video-tool-${tool.key}`"
        @click="emit('select', tool)"
      >
        <img :src="resolveIcon(tool.icon)" class="h-9 w-9 object-contain" :alt="tool.name" />
        <span class="w-full truncate text-center text-xs text-regular">{{ tool.name }}</span>
      </button>
    </div>

    <p class="zf-video-tools__tip">{{ tip }}</p>
  </div>
</template>

<script setup lang="ts">
import type { ExternalTool } from '../external-tools'

withDefaults(
  defineProps<{
    title: string
    tools: ExternalTool[]
    tip?: string
    closable?: boolean
  }>(),
  {
    tip: '需要本机已安装对应客户端，否则点击无反应',
    closable: false,
  }
)

const emit = defineEmits<{
  (_e: 'select', _tool: ExternalTool): void
  (_e: 'close'): void
}>()

const iconUrlMap = import.meta.glob<string>('../../../../../assets/image/video-*.png', {
  eager: true,
  query: '?url',
  import: 'default',
})

function resolveIcon(icon: string): string {
  const entry = Object.entries(iconUrlMap).find(([path]) => path.endsWith(`/${icon}`))
  return entry?.[1] ?? ''
}
</script>

<style scoped lang="scss">
.zf-video-tools {
  @apply w-full;
}

.zf-video-tools__head {
  @apply mb-3 flex items-center justify-between gap-2;
}

.zf-video-tools__close {
  @apply flex h-7 w-7 items-center justify-center rounded-zf-md text-secondary transition-colors;

  &:hover {
    @apply bg-zf-hover text-primary;
  }
}

.zf-video-tools__grid {
  @apply grid grid-cols-3 gap-1.5;
}

.zf-video-tools__item {
  @apply flex flex-col items-center gap-1.5 rounded-zf-md px-1 py-2.5 transition-colors;

  &:hover {
    @apply bg-zf-hover;
  }

  &:active {
    @apply bg-zp/10;
  }
}

.zf-video-tools__tip {
  @apply mt-2.5 text-xs leading-relaxed text-placeholder;
}
</style>
