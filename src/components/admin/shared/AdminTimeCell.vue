<template>
  <span v-if="!value" class="text-placeholder">—</span>
  <span v-else class="zf-admin-cell-stack" :title="value">
    <span class="zf-admin-cell-main zf-admin-cell-main--plain tabular-nums">{{ relative }}</span>
    <time
      class="whitespace-normal text-xs tabular-nums leading-4 text-secondary [word-break:normal]"
      >{{ value }}</time
    >
  </span>
</template>

<script setup lang="ts">
import { formatRelativeTime, formatTimeUntil } from '~/utils'

const props = defineProps<{
  value?: string | null
}>()

const relative = computed(() => {
  if (!props.value) return ''
  return formatTimeUntil(props.value) || formatRelativeTime(props.value)
})
</script>
