<template>
  <span v-if="link" class="flex min-w-0 items-center gap-1">
    <a
      :href="link"
      target="_blank"
      rel="noopener noreferrer"
      class="link truncate font-mono text-xs"
      :title="`打开短链 ${link}`"
      >{{ path }}</a
    >
    <span class="zf-admin-cell-tools" :class="{ 'zf-admin-cell-tools--active': !hoverCopy }">
      <ZCopyButton class="zf-admin-cell-tool" :text="link" label="短链" />
    </span>
  </span>
  <span v-else class="text-placeholder">—</span>
</template>

<script setup lang="ts">
import ZCopyButton from '~/components/ZCopyButton.vue'

const props = defineProps<{ link: string; hoverCopy?: boolean }>()

const path = computed(() => {
  try {
    return new URL(props.link).pathname
  } catch {
    return props.link
  }
})
</script>
