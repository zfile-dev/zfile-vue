<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Ref } from 'vue'
import { storeToRefs } from 'pinia'
import { formatLocalDateTime, formatUptime } from '~/utils'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import useRuntimeEnvStore from '~/stores/runtime-env'
import { vacuumDbReq } from '~/api/admin/admin-system'
import type { DbVacuumResult } from '~/api/admin/admin-system'
import useSystemLogDownload from '~/composables/admin/useSystemLogDownload'
import type { MonitorInfo } from '~/types/admin/monitor'

const props = defineProps<{ info: MonitorInfo | null }>()

const toast = useToast()
const runtimeEnvStore = useRuntimeEnvStore()
const { env } = storeToRefs(runtimeEnvStore)

const dbPath = computed(() => env.value?.criticalPaths?.find((item) => item.key === 'db') ?? null)
const logPath = computed(() => env.value?.criticalPaths?.find((item) => item.key === 'log') ?? null)
const inContainer = computed(() => !!env.value?.inContainer)
const isSqlite = computed(() => /sqlite/i.test(env.value?.dbType ?? ''))

const startedAt = (uptime?: number | null) => {
  if (uptime === undefined || uptime === null) return '-'
  return formatLocalDateTime(new Date(Date.now() - uptime * 1000)) ?? '-'
}

const systemUptimeText = computed(() => formatUptime(props.info?.system?.systemUptime))
const appUptimeText = computed(() => formatUptime(props.info?.process?.appUptime))
const bootAtText = computed(() => startedAt(props.info?.system?.systemUptime))
const appStartAtText = computed(() => startedAt(props.info?.process?.appUptime))

const vacuumArmed = ref(false)
const logArmed = ref(false)
const vacuuming = ref(false)
let armTimer: ReturnType<typeof setTimeout> | undefined

const arm = (flag: Ref<boolean>) => {
  flag.value = true
  clearTimeout(armTimer)
  armTimer = setTimeout(() => {
    vacuumArmed.value = false
    logArmed.value = false
  }, 3000)
}

const onVacuum = async () => {
  if (!vacuumArmed.value) {
    arm(vacuumArmed)
    return
  }
  vacuumArmed.value = false
  vacuuming.value = true
  try {
    const res = await vacuumDbReq()
    const result = (res as { data?: DbVacuumResult }).data
    toast.success(
      `数据库压缩完成，回收 ${result?.reclaimedReadable ?? '0 B'}，耗时 ${result?.durationMs ?? 0}ms`
    )
    await runtimeEnvStore.fetch()
  } catch (error) {
    console.error('数据库压缩失败:', error)
  } finally {
    vacuuming.value = false
  }
}

const { downloadSystemLogs } = useSystemLogDownload({ source: 'DashboardMonitor' })

const onDownloadLogs = async () => {
  if (!logArmed.value) {
    arm(logArmed)
    return
  }
  logArmed.value = false
  await downloadSystemLogs()
}

onMounted(() => runtimeEnvStore.ensureLoaded())
onBeforeUnmount(() => clearTimeout(armTimer))
</script>

<template>
  <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
    <ZDataCard :interactive="false" rounded="xl">
      <div class="text-xs text-placeholder">系统运行时长</div>
      <div class="mt-1.5 text-sm font-semibold text-primary">{{ systemUptimeText }}</div>
      <div
        class="mt-1 truncate text-xs tabular-nums text-placeholder"
        :title="`开机于 ${bootAtText}`"
      >
        开机于 {{ bootAtText }}
      </div>
    </ZDataCard>

    <ZDataCard :interactive="false" rounded="xl">
      <div class="text-xs text-placeholder">应用运行时长</div>
      <div class="mt-1.5 text-sm font-semibold text-primary">{{ appUptimeText }}</div>
      <div
        class="mt-1 truncate text-xs tabular-nums text-placeholder"
        :title="`启动于 ${appStartAtText}`"
      >
        启动于 {{ appStartAtText }}
      </div>
    </ZDataCard>

    <ZDataCard :interactive="false" rounded="xl">
      <div class="text-xs text-placeholder">PID</div>
      <div class="mt-1.5 text-sm font-semibold tabular-nums text-primary">
        {{ info?.process?.pid ?? '-' }}
      </div>
      <div class="mt-1 text-xs text-placeholder">ZFile 主进程</div>
    </ZDataCard>

    <ZDataCard :interactive="false" rounded="xl">
      <div class="text-xs text-placeholder">数据库类型</div>
      <div class="mt-1.5 text-sm font-semibold text-primary">{{ env?.dbType || '-' }}</div>
      <div class="mt-1 text-xs text-placeholder">
        {{ isSqlite ? '嵌入式数据库' : '外部数据库' }}
      </div>
    </ZDataCard>

    <ZDataCard :interactive="false" rounded="xl">
      <div class="flex items-center gap-1.5">
        <span class="text-xs text-placeholder">数据库目录</span>
        <ZStatusBadge v-if="inContainer" type="primary" size="sm">宿主机</ZStatusBadge>
      </div>
      <div class="mt-1.5 text-sm font-semibold tabular-nums text-primary">
        {{ dbPath?.sizeReadable || '—' }}
      </div>
      <div class="mt-1 flex items-center justify-between gap-2">
        <span
          class="truncate text-xs tabular-nums text-placeholder"
          :title="dbPath?.containerPath ?? ''"
        >
          {{ dbPath?.containerPath || '外部数据库' }}
        </span>
        <button
          v-if="isSqlite"
          type="button"
          class="shrink-0 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          :class="vacuumArmed ? 'font-medium text-danger' : 'text-zp hover:text-zp-dark'"
          :disabled="vacuuming"
          title="SQLite VACUUM，回收删除记录占用的空间"
          @click="onVacuum"
        >
          {{ vacuuming ? '压缩中…' : vacuumArmed ? '确认压缩？' : '压缩' }}
        </button>
      </div>
    </ZDataCard>

    <ZDataCard :interactive="false" rounded="xl">
      <div class="flex items-center gap-1.5">
        <span class="text-xs text-placeholder">日志目录</span>
        <ZStatusBadge v-if="inContainer" type="primary" size="sm">宿主机</ZStatusBadge>
      </div>
      <div class="mt-1.5 text-sm font-semibold tabular-nums text-primary">
        {{ logPath?.sizeReadable || '—' }}
      </div>
      <div class="mt-1 flex items-center justify-between gap-2">
        <span
          class="truncate text-xs tabular-nums text-placeholder"
          :title="logPath?.containerPath ?? ''"
        >
          {{ logPath?.containerPath || '-' }}
        </span>
        <button
          type="button"
          class="shrink-0 text-xs transition-colors"
          :class="logArmed ? 'font-medium text-danger' : 'text-zp hover:text-zp-dark'"
          title="打包下载系统诊断日志"
          @click="onDownloadLogs"
        >
          {{ logArmed ? '确认下载？' : '下载日志' }}
        </button>
      </div>
    </ZDataCard>
  </div>
</template>
