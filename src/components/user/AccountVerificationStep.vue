<template>
  <ZDialog
    v-if="dialog"
    :model-value="true"
    dialog-class="zf-dialog-max-w-95"
    width="432px"
    :title="verification.title"
    :icon="verification.icon"
    :subtitle="verification.subtitle"
    :show-footer="false"
    align-center
    append-to-body
    :before-close="beforeClose"
    @opened="emit('opened')"
    @update:model-value="emit('cancel')"
  >
    <slot />
  </ZDialog>
  <slot v-else />
</template>

<script setup lang="ts">
import type { Component } from 'vue'

const props = defineProps<{
  dialog: boolean
  verification: { title: string; subtitle?: string; icon?: Component }
  busy: boolean
}>()
const emit = defineEmits<{ cancel: []; opened: [] }>()
const beforeClose = (done: () => void) => {
  if (!props.busy) done()
}
</script>
