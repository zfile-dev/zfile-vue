<template>
  <span v-if="!value" class="zf-admin-status zf-admin-status--neutral">{{ permanentText }}</span>
  <span v-else class="zf-admin-cell-stack" :title="localTime">
    <span class="zf-admin-status" :class="`zf-admin-status--${state.tone}`">{{ state.text }}</span>
    <time
      :datetime="value.replace(' ', 'T') + '+08:00'"
      class="whitespace-nowrap text-xs tabular-nums leading-4 text-secondary"
      >{{ localTime }}</time
    >
  </span>
</template>

<script setup lang="ts">
import { formatLocalDateTime, formatTimeUntil } from '~/utils'
import { parseServerTime } from '~/utils/server-time'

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

const timestamp = computed(() => parseServerTime(props.value ?? ''))
const localTime = computed(() => formatLocalDateTime(timestamp.value) ?? '')

const state = computed(() => {
  const expired = props.expired ?? timestamp.value <= Date.now()
  if (expired) return { tone: 'danger', text: '已过期' }
  const until = formatTimeUntil(timestamp.value)
  if (!until) return { tone: 'warning', text: '即将到期' }
  const remaining = timestamp.value - Date.now()
  return {
    tone: remaining < props.soonHours * 3600 * 1000 ? 'warning' : 'success',
    text: `${until}过期`,
  }
})
</script>
