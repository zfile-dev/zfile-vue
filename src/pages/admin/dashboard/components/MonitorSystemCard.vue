<script setup lang="ts">
import ZEmptyState from '~/components/ZEmptyState.vue'
import { computed } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { GaugeChart } from 'echarts/charts'
import VChart from 'vue-echarts'
import AdminDashboardSection from '~/components/admin/shared/AdminDashboardSection.vue'
import useDarks from '~/composables/useDarks'
import { formatUptime } from '~/utils'
import { formatMonitorBytes, formatMonitorSpeed } from '~/utils/monitor-charts'
import { CHART_PALETTE } from '~/constant/chart-colors'
import {
  buildMonitorGaugeOption,
  MONITOR_SERIES_COLORS,
} from '~/composables/admin/dashboard/useDashboardMonitorTrend'
import type { MonitorInfo } from '~/types/admin/monitor'

use([CanvasRenderer, GaugeChart])

const props = withDefaults(
  defineProps<{
    info: MonitorInfo | null
    loading: boolean
    loadError: boolean
    dbType?: string | null
  }>(),
  { dbType: null }
)

const emit = defineEmits<{ retry: [] }>()

const { isDark } = useDarks()
const gaugeTheme = ref(isDark.value)
watch(isDark, () => nextTick(() => (gaugeTheme.value = isDark.value)), { flush: 'post' })

const cpuGaugeOption = computed(() =>
  buildMonitorGaugeOption(
    props.info?.system?.cpuUsage ?? null,
    MONITOR_SERIES_COLORS.cpu,
    'CPU 使用率',
    gaugeTheme.value
  )
)
const memGaugeOption = computed(() =>
  buildMonitorGaugeOption(
    props.info?.system?.memoryUsage ?? null,
    MONITOR_SERIES_COLORS.memory,
    '内存使用率',
    gaugeTheme.value
  )
)

const processMemoryPercent = computed(() => {
  const total = props.info?.system?.totalMemory
  const used = props.info?.process?.processMemory
  if (!total || used == null) return null
  return ((used / total) * 100).toFixed(1)
})

const processCpuText = computed(() => {
  const v = props.info?.process?.processCpuUsage
  return v == null ? '—' : `${v.toFixed(1)}%`
})
</script>

<template>
  <AdminDashboardSection title="系统信息" rounded="xl">
    <template #action><slot name="status" /></template>
    <div v-if="loading && !info" class="space-y-3">
      <div v-for="i in 6" :key="i" class="h-5 animate-pulse rounded-zf-sm bg-zf-hover" />
    </div>

    <ZEmptyState
      v-else-if="loadError && !info"
      illustration="error"
      label="监控数据加载失败"
      compact
    >
      <button type="button" class="text-xs text-zp hover:underline" @click="emit('retry')">
        重试
      </button>
    </ZEmptyState>

    <template v-else-if="info">
      <div
        v-if="info.samplingStopped || info.samplingWarning"
        class="mb-3 rounded-zf-lg bg-zf-tile px-3.5 py-2.5 text-xs text-secondary"
        role="status"
      >
        {{ info.samplingWarning || '监控采集失败，已停止采集，重启 ZFile 后重新采集' }}
      </div>
      <div class="flex gap-3">
        <div class="min-w-0 flex-1">
          <VChart :option="cpuGaugeOption" autoresize class="h-32 w-full" />
        </div>
        <div class="min-w-0 flex-1">
          <VChart :option="memGaugeOption" autoresize class="h-32 w-full" />
        </div>
      </div>

      <div class="mt-3 grid grid-cols-2 gap-3">
        <div class="flex min-w-0 items-center gap-2.5">
          <span
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-zf-md"
            :style="{ backgroundColor: `${CHART_PALETTE.amber}14`, color: CHART_PALETTE.amber }"
          >
            <i-heroicons-arrow-up class="h-3.5 w-3.5" />
          </span>
          <div class="min-w-0">
            <div class="text-xs text-placeholder">上行</div>
            <div
              class="truncate text-sm font-semibold tabular-nums text-primary"
              :title="formatMonitorSpeed(info.network?.uploadSpeed)"
            >
              {{ formatMonitorSpeed(info.network?.uploadSpeed) }}
            </div>
          </div>
        </div>
        <div class="flex min-w-0 items-center gap-2.5">
          <span
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-zf-md"
            :style="{ backgroundColor: `${CHART_PALETTE.sky}14`, color: CHART_PALETTE.sky }"
          >
            <i-heroicons-arrow-down class="h-3.5 w-3.5" />
          </span>
          <div class="min-w-0">
            <div class="text-xs text-placeholder">下行</div>
            <div
              class="truncate text-sm font-semibold tabular-nums text-primary"
              :title="formatMonitorSpeed(info.network?.downloadSpeed)"
            >
              {{ formatMonitorSpeed(info.network?.downloadSpeed) }}
            </div>
          </div>
        </div>
      </div>

      <dl class="mt-4 space-y-2.5 border-t border-border-light pt-4 text-xs">
        <div class="flex justify-between gap-3">
          <dt class="shrink-0 text-placeholder">操作系统</dt>
          <dd class="truncate text-right text-regular" :title="info.system?.osName">
            {{ info.system?.osName || '-' }} · {{ info.system?.osArch || '-' }}
          </dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="shrink-0 text-placeholder">主机名</dt>
          <dd class="truncate text-right tabular-nums text-regular">
            {{ info.system?.hostName || '-' }}
          </dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="shrink-0 text-placeholder">CPU</dt>
          <dd class="truncate text-right text-regular" :title="info.system?.cpuModel ?? undefined">
            {{ info.system?.cpuCores ?? '-' }} 核 · {{ info.system?.cpuModel || '-' }}
          </dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="shrink-0 text-placeholder">内存</dt>
          <dd class="text-right tabular-nums text-regular">
            {{ formatMonitorBytes(info.system?.usedMemory) }} /
            {{ formatMonitorBytes(info.system?.totalMemory) }}
          </dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="shrink-0 text-placeholder">数据库</dt>
          <dd class="text-right text-regular">{{ dbType || '-' }}</dd>
        </div>
      </dl>

      <div class="mt-4 border-t border-border-light pt-4">
        <div class="mb-2.5 text-xs font-medium text-secondary">ZFile 进程</div>
        <dl class="space-y-2.5 text-xs">
          <div class="flex justify-between gap-3">
            <dt class="shrink-0 text-placeholder">PID</dt>
            <dd class="text-right tabular-nums text-regular">{{ info.process?.pid ?? '-' }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="shrink-0 text-placeholder">运行时长</dt>
            <dd class="text-right text-regular">{{ formatUptime(info.process?.appUptime) }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="shrink-0 text-placeholder">进程 CPU</dt>
            <dd class="text-right tabular-nums text-regular">{{ processCpuText }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="shrink-0 text-placeholder">
              {{ info.system?.osName?.startsWith('Windows') ? '专用提交内存' : '驻留内存' }}
            </dt>
            <dd class="text-right tabular-nums text-regular">
              {{ formatMonitorBytes(info.process?.processMemory) }}
              <span v-if="processMemoryPercent" class="text-xs text-placeholder">
                占系统 {{ processMemoryPercent }}%
              </span>
            </dd>
          </div>
        </dl>
      </div>
    </template>
  </AdminDashboardSection>
</template>
