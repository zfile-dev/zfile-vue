<template>
  <section class="overflow-hidden rounded-zf-xl border border-zf-edge bg-surface shadow-zf-card">
    <div class="flex items-center gap-4 px-4 py-4">
      <div class="relative h-12 w-12 shrink-0 sm:h-16 sm:w-16">
        <svg viewBox="0 0 80 80" class="h-full w-full -rotate-90" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            stroke="var(--el-border-color-lighter)"
            stroke-width="7"
          />
          <circle
            cx="40"
            cy="40"
            r="34"
            fill="none"
            :stroke="overallTone.color"
            stroke-width="7"
            stroke-linecap="round"
            :stroke-dasharray="CIRCUMFERENCE"
            :stroke-dashoffset="dashOffset"
            class="transition-[stroke-dashoffset,stroke] duration-500 ease-out motion-reduce:transition-none"
          />
        </svg>
        <div class="absolute inset-0 flex items-center justify-center">
          <span v-if="isRunning" class="text-sm font-semibold text-primary">
            {{ progressPercent }}%
          </span>
          <component :is="headline.icon" v-else class="h-5 w-5" :style="overallTone.style" />
        </div>
      </div>

      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h2 class="text-sm font-semibold text-primary">{{ headline.title }}</h2>
          <p class="min-w-0 text-xs text-placeholder" aria-live="polite">
            {{ headline.description }}
          </p>
        </div>
        <div class="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-placeholder">
          <span class="inline-flex items-center gap-1.5">
            <i-lucide-clock-3 class="h-3.5 w-3.5" />
            {{ isRunning ? '已用时' : '检测耗时' }} {{ formatElapsed(elapsedMs) }}
          </span>
          <span class="inline-flex items-center gap-1.5">
            <i-lucide-badge-check class="h-3.5 w-3.5" />
            已完成 {{ result.finishedCount }} / {{ result.totalCount }} 项
          </span>
          <span v-if="checkedAtText" class="inline-flex items-center gap-1.5">
            <i-lucide-calendar-days class="h-3.5 w-3.5" />
            {{ checkedAtText }}
          </span>
        </div>
        <div v-if="runningNames" class="mt-1 text-xs text-placeholder">
          正在检测：{{ runningNames }}
        </div>
      </div>
    </div>

    <div class="border-t border-border-light px-4 py-3">
      <div class="zf-diagnostic-stacked-bar" role="group" :aria-label="stackedBarAriaLabel">
        <el-tooltip
          v-for="segment in segments"
          :key="segment.status"
          placement="top"
          :content="`${segment.label} ${segment.count} 项，点击筛选`"
          :show-after="150"
        >
          <button
            type="button"
            class="zf-diagnostic-stacked-bar__segment"
            :class="{
              'zf-diagnostic-stacked-bar__segment--active': filter === segment.status,
              'zf-diagnostic-stacked-bar__segment--first': segment.isFirst,
              'zf-diagnostic-stacked-bar__segment--last': segment.isLast,
            }"
            :style="segment.style"
            :aria-label="`${segment.label} ${segment.count} 项，点击筛选`"
            :aria-pressed="filter === segment.status"
            :data-testid="`diagnostic-bar-filter-${segment.status}`"
            @click="updateFilter(segment.status)"
          />
        </el-tooltip>
      </div>
      <div class="zf-scrollbar-none mt-2.5 flex gap-1.5 overflow-x-auto md:flex-wrap">
        <button
          v-for="chip in filterChips"
          :key="chip.value"
          type="button"
          class="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors duration-200 motion-reduce:transition-none md:min-h-0"
          :class="
            filter === chip.value
              ? 'border-zp bg-zp/10 font-medium text-zp'
              : 'border-border-light text-secondary hover:bg-zf-hover'
          "
          :disabled="chip.count === 0 && chip.value !== 'ALL'"
          :aria-pressed="filter === chip.value"
          :data-testid="`diagnostic-filter-${chip.value}`"
          @click="updateFilter(chip.value)"
        >
          <span
            v-if="chip.value !== 'ALL'"
            class="h-1.5 w-1.5 rounded-full"
            :style="chip.dotStyle"
          />
          {{ chip.label }}
          <span class="font-semibold" :style="chip.textStyle">{{ chip.count }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type {
  DiagnosticItemResult,
  DiagnosticStatus,
  SystemDiagnosticResult,
} from '~/api/admin/admin-diagnostic'
import {
  formatCheckedAt,
  formatElapsed,
  STATUS_META,
  type DiagnosticFilter,
} from '~/components/admin/diagnostic/diagnostic-view'

const props = defineProps<{
  result: SystemDiagnosticResult
  items: DiagnosticItemResult[]
  elapsedMs: number
  filter: DiagnosticFilter
}>()

const emit = defineEmits<{
  'update:filter': [_filter: DiagnosticFilter]
}>()

const CIRCUMFERENCE = 2 * Math.PI * 34
const STATUS_COLORS: Record<DiagnosticStatus, string> = {
  HEALTHY: 'var(--el-color-success)',
  WARNING: 'var(--el-color-warning)',
  FAILED: 'var(--el-color-danger)',
  SKIPPED: 'var(--el-text-color-secondary)',
}
const STATUS_ORDER: DiagnosticStatus[] = ['HEALTHY', 'WARNING', 'FAILED', 'SKIPPED']

const isRunning = computed(() => props.result.taskStatus === 'RUNNING')
const isCancelled = computed(() => props.result.taskStatus === 'CANCELLED')

const checkedAtText = computed(() => {
  const text = formatCheckedAt(props.result.checkedAt)
  return text ? `完成于 ${text}` : ''
})

const progressPercent = computed(() => {
  const { finishedCount, totalCount } = props.result
  if (totalCount <= 0) return 0
  return Math.round((finishedCount / totalCount) * 100)
})

const dashOffset = computed(() => CIRCUMFERENCE * (1 - progressPercent.value / 100))

const runningNames = computed(() =>
  props.result.items
    .filter((item) => item.state === 'RUNNING')
    .map((item) => item.name)
    .slice(0, 3)
    .join('、')
)

const headline = computed(() => {
  const { failedCount, warningCount, finishedCount, totalCount, status } = props.result

  if (isRunning.value) {
    return {
      ...STATUS_META.HEALTHY,
      title: '正在检测系统状态',
      description: '存储源与第三方服务会逐项返回结果，可随时停止检测。',
    }
  }
  if (isCancelled.value) {
    return {
      ...STATUS_META.SKIPPED,
      title: '诊断已停止',
      description: `已完成 ${finishedCount} 项检测，未完成的诊断项记为已跳过。`,
    }
  }
  if (status === 'FAILED') {
    return {
      ...STATUS_META.FAILED,
      title: '发现需要处理的异常',
      description: `检测到 ${failedCount} 项异常、${warningCount} 项警告，请优先处理异常项。`,
    }
  }
  if (status === 'WARNING') {
    return {
      ...STATUS_META.WARNING,
      title: '整体可用，但存在配置风险',
      description: `检测到 ${warningCount} 项需要确认的风险，建议检查预览链路和网络配置。`,
    }
  }
  return {
    ...STATUS_META.HEALTHY,
    title: '系统诊断正常',
    description: `共完成 ${totalCount} 项检测，未发现明显异常。`,
  }
})

const overallTone = computed(() => {
  const color = isRunning.value
    ? 'var(--el-color-primary)'
    : isCancelled.value
      ? STATUS_COLORS.SKIPPED
      : STATUS_COLORS[props.result.status]
  return { color, style: { color } as CSSProperties }
})

const counts = computed(() => {
  const result: Record<DiagnosticStatus, number> = { HEALTHY: 0, WARNING: 0, FAILED: 0, SKIPPED: 0 }
  for (const item of props.items) {
    if (item.state === 'FINISHED' && item.status) result[item.status] += 1
  }
  return result
})

const segments = computed(() => {
  if (props.items.length === 0) return []
  const visibleStatuses = STATUS_ORDER.filter((status) => counts.value[status] > 0)
  return visibleStatuses.map((status, index) => ({
    status,
    label: STATUS_META[status].label,
    count: counts.value[status],
    isFirst: index === 0,
    isLast: index === visibleStatuses.length - 1,
    style: {
      width: `${(counts.value[status] / props.items.length) * 100}%`,
      '--diagnostic-segment-color': STATUS_COLORS[status],
    } as CSSProperties,
  }))
})

const stackedBarAriaLabel = computed(() =>
  STATUS_ORDER.filter((status) => counts.value[status] > 0)
    .map((status) => `${STATUS_META[status].label} ${counts.value[status]} 项`)
    .join('，')
)

const filterChips = computed(() => [
  createFilterChip('ALL', '全部', props.items.length, 'var(--el-text-color-primary)'),
  createFilterChip('HEALTHY', '正常', counts.value.HEALTHY, STATUS_COLORS.HEALTHY),
  createFilterChip('WARNING', '警告', counts.value.WARNING, STATUS_COLORS.WARNING),
  createFilterChip('FAILED', '异常', counts.value.FAILED, STATUS_COLORS.FAILED),
  createFilterChip('SKIPPED', '已跳过', counts.value.SKIPPED, STATUS_COLORS.SKIPPED),
])

const updateFilter = (value: DiagnosticFilter) => {
  emit('update:filter', props.filter === value ? 'ALL' : value)
}

function createFilterChip(value: DiagnosticFilter, label: string, count: number, color: string) {
  return {
    value,
    label,
    count,
    dotStyle: { backgroundColor: color } as CSSProperties,
    textStyle: { color } as CSSProperties,
  }
}
</script>

<style scoped>
.zf-diagnostic-stacked-bar {
  @apply relative flex h-11 w-full gap-px md:h-4;
}

.zf-diagnostic-stacked-bar::before {
  @apply absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-page;
  content: '';
}

.zf-diagnostic-stacked-bar__segment {
  @apply relative z-10 h-full cursor-pointer outline-none;
}

.zf-diagnostic-stacked-bar__segment::before {
  position: absolute;
  inset: 50% 0 auto;
  height: 6px;
  background: var(--diagnostic-segment-color);
  content: '';
  transform: translateY(-50%);
  transition:
    height 200ms ease,
    filter 200ms ease,
    box-shadow 200ms ease;
}

.zf-diagnostic-stacked-bar__segment--first::before {
  @apply rounded-l-full;
}

.zf-diagnostic-stacked-bar__segment--last::before {
  @apply rounded-r-full;
}

.zf-diagnostic-stacked-bar__segment:hover::before,
.zf-diagnostic-stacked-bar__segment:focus-visible::before {
  height: 12px;
  filter: brightness(1.08) saturate(1.08);
  box-shadow: 0 3px 10px color-mix(in srgb, var(--diagnostic-segment-color) 35%, transparent);
}

.zf-diagnostic-stacked-bar__segment:focus-visible {
  @apply rounded-full outline outline-2 outline-offset-1 outline-zp;
}

.zf-diagnostic-stacked-bar__segment--active::before {
  height: 10px;
  filter: saturate(1.12);
  box-shadow: 0 2px 8px color-mix(in srgb, var(--diagnostic-segment-color) 30%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .zf-diagnostic-stacked-bar__segment::before {
    transition: none;
  }
}
</style>
