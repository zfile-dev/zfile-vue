<template>
  <div
    v-if="error"
    class="zf-tone--danger flex h-[65px] w-full items-center justify-between gap-3 rounded-zf-md border px-4"
    role="alert"
  >
    <el-tooltip effect="dark" placement="top" :content="error" :show-after="200">
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <i-heroicons-exclamation-triangle class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span class="truncate">{{ error }}</span>
      </div>
    </el-tooltip>
    <el-button type="danger" link @click="emit('retry')">
      <i-heroicons-arrow-path class="mr-1 h-3.5 w-3.5" aria-hidden="true" />
      重试
    </el-button>
  </div>
  <div v-else class="relative h-[65px] w-full overflow-hidden rounded-zf-md bg-surface">
    <slot :container-class="containerClass" />
    <div
      class="pointer-events-none absolute inset-0 rounded-zf-md border border-border/60"
      aria-hidden="true"
    ></div>
    <transition
      enter-active-class="transition-opacity duration-300"
      leave-active-class="transition-opacity duration-300"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
    >
      <div
        v-if="loading"
        class="pointer-events-none absolute inset-y-0 left-0 flex items-center rounded-zf-md border border-border/60 bg-surface/85 px-4 backdrop-blur-sm"
        :class="
          widgetSize === 'compact'
            ? 'left-1/2 w-[150px] -translate-x-1/2 justify-center'
            : 'w-full max-w-full justify-start'
        "
        role="status"
        aria-label="人机验证加载中"
      >
        <div class="h-2.5 w-24 animate-pulse rounded-full bg-zf-tile"></div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    error?: string
    loading?: boolean
    widgetSize?: 'flexible' | 'compact'
  }>(),
  {
    error: '',
    loading: false,
    widgetSize: 'flexible',
  }
)

const emit = defineEmits<{ (e: 'retry'): void }>()

const containerClass = computed(() => [
  'flex h-full w-full',
  props.widgetSize === 'compact' ? 'justify-center' : 'justify-start',
])
</script>
