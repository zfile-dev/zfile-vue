<template>
  <span class="zf-admin-cell-identity">
    <span
      class="zf-admin-user-cell__avatar"
      :class="size === 'lg' ? 'h-8 w-8 text-sm' : 'h-6 w-6 text-xs'"
      aria-hidden="true"
    >
      {{ avatarText }}
    </span>
    <span class="zf-admin-cell-stack">
      <span class="zf-admin-cell-main flex-wrap" :class="{ 'zf-admin-cell-main--plain': !strong }">
        <span class="max-w-full truncate" :title="name || undefined">{{ name || '-' }}</span>
        <slot name="tags"></slot>
      </span>
      <span v-if="$slots.sub" class="zf-admin-cell-sub"><slot name="sub"></slot></span>
    </span>
  </span>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    name?: string | null
    size?: 'sm' | 'lg'
    strong?: boolean
  }>(),
  {
    name: '',
    size: 'sm',
    strong: false,
  }
)

const avatarText = computed(() => (props.name || '?').charAt(0).toUpperCase())
</script>

<style scoped>
.zf-admin-user-cell__avatar {
  @apply flex shrink-0 items-center justify-center rounded-full bg-zp/10 font-medium text-zp;
}
</style>
