<template>
  <span v-if="!value" class="zf-admin-status zf-admin-status--neutral">{{ permanentText }}</span>
  <span v-else class="zf-admin-cell-stack" :title="value">
    <span class="zf-admin-status" :class="`zf-admin-status--${state.tone}`">{{ state.text }}</span>
    <time
      :datetime="value.replace(' ', 'T')"
      class="whitespace-nowrap text-xs tabular-nums leading-4 text-secondary"
      >{{ value }}</time
    >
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
  if (!until) return { tone: 'warning', text: '即将到期' }
  const remaining = new Date(value.replace(' ', 'T')).getTime() - Date.now()
  return {
    tone: remaining < props.soonHours * 3600 * 1000 ? 'warning' : 'success',
    text: `${until}过期`,
  }
})
</script>
