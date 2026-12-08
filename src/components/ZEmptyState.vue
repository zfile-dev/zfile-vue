<template>
  <div
    class="zf-empty-state"
    :class="{ 'zf-empty-state--compact': compact }"
    :role="illustration === 'error' ? 'alert' : undefined"
  >
    <ZIllustration v-if="illustration" :name="illustration" :compact="compact" />
    <component :is="icon" v-else-if="icon" class="h-8 w-8 text-placeholder" />
    <div :class="illustration ? 'text-base font-semibold text-primary' : 'text-sm text-secondary'">
      {{ label }}
    </div>
    <p v-if="description" class="max-w-md text-center text-sm text-secondary">{{ description }}</p>
    <slot />
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import ZIllustration from '~/components/ZIllustration.vue'
import type { ZIllustrationName } from '~/types/illustration'

defineProps<{
  icon?: Component
  illustration?: ZIllustrationName
  label: string
  description?: string
  compact?: boolean
}>()
</script>

<style scoped>
.zf-empty-state {
  @apply flex flex-col items-center justify-center gap-2 py-10;
}

.zf-empty-state--compact {
  @apply py-6;
}
</style>
