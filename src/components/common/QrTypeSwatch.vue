<template>
  <button
    type="button"
    class="zf-qr-swatch"
    :class="[`zf-qr-swatch--${size}`, { 'is-active': active }]"
    :aria-pressed="active"
    :aria-label="label"
  >
    <img :src="src" alt="" class="h-full w-full rounded-zf-sm object-contain" />
  </button>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    src: string
    active: boolean
    label: string
    size?: 'sm' | 'md'
  }>(),
  {
    size: 'md',
  }
)
</script>

<style scoped>
.zf-qr-swatch {
  @apply shrink-0 cursor-pointer rounded-zf-md border-2 border-border bg-surface transition-[border-color,box-shadow] duration-200 hover:border-zp/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp;
}

.zf-qr-swatch--sm {
  @apply h-8 w-8 p-0.5;
}

.zf-qr-swatch--md {
  @apply h-10 w-10 p-1;
}

.zf-qr-swatch.is-active {
  @apply border-zp shadow-md ring-2 ring-zp/20;
}
</style>
