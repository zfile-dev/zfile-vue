<template>
  <div class="zf-state h-full w-full justify-center py-8" role="alert">
    <div v-if="$slots.icon" class="zf-icon-tile zf-icon-tile--md" :class="`zf-icon-tile--${tone}`">
      <slot name="icon" />
    </div>
    <ZIllustration
      v-else
      name="error"
      :class="{ 'zf-preview-error__warning': tone === 'warning' }"
    />
    <p class="zf-state__title">{{ title }}</p>
    <p v-if="description" class="zf-state__desc break-all">{{ description }}</p>
    <div v-if="$slots.actions" class="zf-state__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import ZIllustration from '~/components/ZIllustration.vue'

withDefaults(
  defineProps<{
    title: string
    description?: string
    tone?: 'danger' | 'warning'
  }>(),
  { description: '', tone: 'danger' }
)
</script>

<style scoped>
.zf-illustration.zf-preview-error__warning {
  --zf-illustration-warn: var(--el-color-warning);
}
</style>
