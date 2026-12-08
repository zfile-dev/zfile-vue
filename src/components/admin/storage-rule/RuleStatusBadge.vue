<template>
  <el-tooltip v-if="status.visible" :content="tooltip" placement="top" :show-after="200">
    <ZStatusBadge :type="status.badgeType" :size="size" dot :aria-label="ariaLabel">
      {{ status.label }}
    </ZStatusBadge>
  </el-tooltip>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  getRuleEffectiveStatus,
  formatEffectiveRangeTooltip,
} from '~/utils/models/rule-effective-status'

const props = withDefaults(
  defineProps<{
    start?: string
    end?: string
    now?: Date
    size?: 'sm' | 'md'
  }>(),
  { start: undefined, end: undefined, now: undefined, size: 'sm' }
)

const status = computed(() => getRuleEffectiveStatus(props.start, props.end, props.now))
const tooltip = computed(() => formatEffectiveRangeTooltip(props.start, props.end))
const ariaLabel = computed(() => `规则状态：${status.value.label}，${tooltip.value}`)
</script>
