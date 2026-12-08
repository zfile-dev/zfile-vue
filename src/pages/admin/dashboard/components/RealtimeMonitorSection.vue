<script setup lang="ts">
import { demoSite, resolveDemoMode } from '~/api/home/site-config'
import { readDemoValue, writeDemoValue } from '~/utils/demo-site'
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import useMonitorData from '~/composables/admin/system-monitor/useMonitorData'
import useDashboardFirstLoad from '~/composables/admin/dashboard/useDashboardFirstLoad'
import useRuntimeEnvStore from '~/stores/runtime-env'
import useStorageConfigStore from '~/stores/storage-config'
import { updateMonitorSettingReq } from '~/api/admin/admin-monitor'
import MonitorSystemCard from '~/pages/admin/dashboard/components/MonitorSystemCard.vue'
import MonitorTrendCard from '~/pages/admin/dashboard/components/MonitorTrendCard.vue'
import MonitorEnvCards from '~/pages/admin/dashboard/components/MonitorEnvCards.vue'
import type { DashboardMonitorRange } from '~/composables/admin/dashboard/useDashboardMonitorTrend'

const props = withDefaults(defineProps<{ paused?: boolean; refreshInterval?: number }>(), {
  paused: false,
  refreshInterval: 10,
})

const { markSectionLoaded } = useDashboardFirstLoad()
const runtimeEnvStore = useRuntimeEnvStore()
const { env: runtimeEnv } = storeToRefs(runtimeEnvStore)
const storageConfigStore = useStorageConfigStore()

const range = ref<DashboardMonitorRange>('recent')

const {
  monitorData: monitorInfo,
  isLoading,
  isError,
  transport,
  refresh: refreshMonitor,
  start,
  stop,
} = useMonitorData()

const updatedAt = ref('')
watch(monitorInfo, (info) => {
  updatedAt.value = info ? new Date().toLocaleTimeString('zh-CN', { hour12: false }) : ''
})

const recentHistory = computed(() => monitorInfo.value?.trend ?? [])
const dbType = computed(() => runtimeEnv.value?.dbType ?? null)

const realtimeActive = computed(() => range.value === 'recent' && !props.paused)
const updateStatus = computed(() => {
  if (props.paused) return '自动更新已暂停'
  if (isError.value || transport.value === 'error') return '监控更新失败'
  if (transport.value === 'connecting') return '正在连接实时监控'
  return transport.value === 'sse' ? 'SSE 实时更新' : 'HTTP 自动更新'
})
watch([realtimeActive, () => props.refreshInterval], ([active, interval]) => {
  if (active) {
    start(interval)
  } else {
    stop()
  }
})

const demoSmooth = ref<boolean>()
watch(
  demoSite,
  (active) => {
    demoSmooth.value = active ? readDemoValue('monitor-smooth', undefined) : undefined
  },
  { immediate: true }
)

const persistEwma = async (val: boolean) => {
  try {
    if (await resolveDemoMode()) {
      writeDemoValue('monitor-smooth', val)
      demoSmooth.value = val
    } else {
      await updateMonitorSettingReq(val)
      storageConfigStore.globalConfig.monitorEwmaEnabled = val
    }
  } catch (error) {
    console.error('保存监控平滑设置失败:', error)
  }
}

const ewmaOn = computed({
  get: () => demoSmooth.value ?? storageConfigStore.globalConfig.monitorEwmaEnabled ?? true,
  set: (val: boolean) => {
    void persistEwma(val)
  },
})

const trendCardRef = ref<InstanceType<typeof MonitorTrendCard> | null>(null)

const refresh = async (manual = false) => {
  const jobs: Array<Promise<unknown>> = [refreshMonitor(manual)]
  if (manual) jobs.push(runtimeEnvStore.fetch())
  if (range.value !== 'recent') {
    const reload = trendCardRef.value?.reloadTrend()
    if (reload) jobs.push(reload)
  }
  await Promise.allSettled(jobs)
}

defineExpose({ refresh })

let monitorMarked = false
watch(isLoading, (loading) => {
  if (!loading && !monitorMarked) {
    monitorMarked = true
    markSectionLoaded('monitor')
  }
})

onMounted(() => {
  if (props.paused) {
    void refreshMonitor()
  } else {
    start(props.refreshInterval)
  }
  runtimeEnvStore.ensureLoaded()
})
</script>

<template>
  <div id="monitor" class="space-y-4">
    <div class="text-right text-xs text-secondary" role="status">
      {{ updateStatus
      }}<span v-if="updatedAt"> · {{ isError ? '上次成功' : '更新于' }} {{ updatedAt }}</span>
    </div>
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <MonitorSystemCard
        :info="monitorInfo"
        :loading="isLoading"
        :load-error="isError"
        :db-type="dbType"
        @retry="refreshMonitor(true)"
      />
      <MonitorTrendCard
        ref="trendCardRef"
        v-model:range="range"
        v-model:ewma="ewmaOn"
        :recent-history="recentHistory"
        :recent-loading="isLoading"
        :recent-error="isError"
        @retry="refreshMonitor(true)"
      />
    </div>
    <MonitorEnvCards :info="monitorInfo" />
  </div>
</template>
