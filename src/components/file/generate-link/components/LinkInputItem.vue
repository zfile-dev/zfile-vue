<template>
  <div>
    <div class="mb-2 flex items-center justify-between">
      <div class="flex min-w-0 items-center gap-3">
        <span class="flex items-center gap-2 text-sm font-medium text-regular">
          <span class="h-2 w-2 rounded-full" :class="dotColor"></span>
          {{ label }}
        </span>
        <button
          v-if="headerActionLabel"
          type="button"
          class="inline-flex items-center gap-1 text-xs text-secondary transition-colors hover:text-zp"
          @click="emit('header-action')"
        >
          <i-heroicons-arrow-uturn-left class="h-3 w-3" aria-hidden="true" />
          {{ headerActionLabel }}
        </button>
      </div>
      <span v-if="!ready" class="text-xs text-placeholder">{{ hint }}</span>
    </div>
    <Transition name="link-ready" mode="out-in">
      <div
        v-if="ready"
        key="ready"
        class="link-input-wrapper overflow-hidden rounded-zf-lg border border-border-light bg-surface shadow-sm"
      >
        <div class="flex items-center">
          <input
            readonly
            class="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-regular outline-none"
            :value="link"
            @click="handleCopy"
          />
          <button
            type="button"
            class="flex shrink-0 items-center gap-1 border-l border-border-light px-3 py-2.5 text-sm transition-colors hover:bg-zp/10"
            :class="justCopied ? 'copy-success text-success' : 'text-zp'"
            :aria-label="justCopied ? `${label}已复制` : `复制${label}`"
            @click="handleCopy"
          >
            <i-heroicons-check v-if="justCopied" class="h-4 w-4" aria-hidden="true" />
            <i-ic-baseline-content-copy v-else class="h-4 w-4" aria-hidden="true" />
            <span class="hidden sm:inline">{{ justCopied ? '已复制' : '复制' }}</span>
          </button>
        </div>
      </div>
      <div
        v-else
        key="placeholder"
        class="zf-dashed-frame zf-dashed-frame--inline text-placeholder"
      >
        <i-heroicons-lock-closed class="h-4 w-4 shrink-0 opacity-50" />
        <span class="truncate">{{ hint }}</span>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  label: string
  link: string
  ready: boolean
  copyHandler: (_link: string) => Promise<boolean>
  dotColor?: string
  hint?: string
  headerActionLabel?: string
}>()

const emit = defineEmits<{
  (_e: 'header-action'): void
}>()

const justCopied = ref(false)
const copying = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | null = null
let disposed = false

const handleCopy = async () => {
  if (!props.ready || !props.link || copying.value) return
  copying.value = true
  try {
    const copied = await props.copyHandler(props.link)
    if (!copied || disposed) return
    justCopied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      justCopied.value = false
    }, 1500)
  } finally {
    if (!disposed) copying.value = false
  }
}

onBeforeUnmount(() => {
  disposed = true
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<style scoped>
.link-input-wrapper {
  transition:
    border-color 0.3s,
    background-color 0.3s;
}

.link-ready-enter-active,
.link-ready-leave-active {
  transition:
    opacity 0.2s cubic-bezier(0.25, 1, 0.5, 1),
    transform 0.2s cubic-bezier(0.25, 1, 0.5, 1);
}

.link-ready-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.link-ready-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.copy-success {
  animation: copy-pulse 0.3s cubic-bezier(0.25, 1, 0.5, 1);
}

@keyframes copy-pulse {
  0% {
    transform: scale(1);
  }
  40% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .link-ready-enter-active,
  .link-ready-leave-active {
    transition-duration: 0.01ms;
  }

  .copy-success {
    animation-duration: 0.01ms;
  }
}
</style>
