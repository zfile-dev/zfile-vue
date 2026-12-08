<template>
  <button
    type="button"
    class="flex h-10 w-32 shrink-0 items-center justify-center overflow-hidden rounded-zf-md border border-border bg-zf-tile transition-colors hover:border-border-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
    aria-label="刷新图形验证码"
    @click="emit('refresh')"
  >
    <img v-if="src" :src="src" class="h-full w-full object-fill" alt="图形验证码" />
    <span v-else class="text-xs text-secondary">{{ loading ? '加载中…' : '点击刷新' }}</span>
  </button>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ src?: string; loading?: boolean }>(), {
  src: '',
  loading: false,
})

const emit = defineEmits<{ (e: 'refresh'): void }>()
</script>
