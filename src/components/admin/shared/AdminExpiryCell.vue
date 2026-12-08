<template>
  <span v-if="!value" class="zf-admin-status zf-admin-status--neutral">{{ permanentText }}</span>
  <span v-else class="zf-admin-cell-stack" :title="value">
    <span class="zf-admin-status" :class="`zf-admin-status--${state.tone}`">{{ state.text }}</span>
    <span class="zf-admin-cell-sub tabular-nums">{{ value }}</span>
  </span>
</template>

<script setup lang="ts">
import { formatTimeUntil, isDateTimeBeforeCurrentMinute } from '~/utils'

const props = withDefaults(
  defineProps<{
    value?: string | null
    expired?: boolean
    permanentText?: string
    soonHours?: number
  }>(),
  {
    value: null,
    expired: undefined,
    permanentText: '永久有效',
    soonHours: 48,
  }
)

const state = computed(() => {
  const value = props.value ?? ''
  const expired = props.expired ?? isDateTimeBeforeCurrentMinute(value)
  if (expired) return { tone: 'danger', text: '已过期' }
  const until = formatTimeUntil(value)
  const remaining = new Date(value.replace(' ', 'T')).getTime() - Date.now()
  const soon = remaining < props.soonHours * 3600 * 1000
  return { tone: soon ? 'warning' : 'success', text: until ? `${until}过期` : value }
})
</script>
