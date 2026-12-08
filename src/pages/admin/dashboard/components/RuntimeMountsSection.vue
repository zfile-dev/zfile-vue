<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'

import type { CriticalPathItem } from '~/api/admin/admin-system'
import type { DockerMetadataUnavailableReason } from '~/api/admin/admin-monitor'
import useRuntimeEnvStore from '~/stores/runtime-env'
import useDockerMetaStore from '~/stores/docker-meta'
import AdminDashboardSection from '~/components/admin/shared/AdminDashboardSection.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import RuntimeMountTable from '~/components/admin/system-monitor/RuntimeMountTable.vue'
import useDashboardFirstLoad from '~/composables/admin/dashboard/useDashboardFirstLoad'
import ZCopyButton from '~/components/ZCopyButton.vue'
import { formatLocalDateTime } from '~/utils/models/time'

const runtimeEnvStore = useRuntimeEnvStore()
const { env, loading: envLoading, error: envError } = storeToRefs(runtimeEnvStore)

const dockerMetaStore = useDockerMetaStore()
const { meta: dockerMeta } = storeToRefs(dockerMetaStore)

const { markSectionLoaded } = useDashboardFirstLoad()

const highRiskPaths = computed(() =>
  (env.value?.criticalPaths ?? []).filter(
    (item) =>
      item.severity === 'HIGH' &&
      (item.status === 'UNMOUNTED' || item.status === 'ANON_VOLUME' || item.status === 'READ_ONLY')
  )
)

const hasHighRisk = computed(() => highRiskPaths.value.length > 0)

const highRiskText = computed(() => {
  const db = highRiskPaths.value.find((item) => item.key === 'db')
  if (db) {
    if (db.status === 'READ_ONLY') {
      return '检测到数据库目录为只读挂载，系统无法正常写入数据，请调整为读写挂载。'
    }
    return db.status === 'ANON_VOLUME'
      ? '检测到数据库目录命中 Docker 匿名卷，容器重建后数据将丢失，请按下表建议配置持久化挂载。'
      : '检测到数据库目录未挂载到宿主机，容器重建后数据将丢失，请按下表建议配置持久化挂载。'
  }
  const names = highRiskPaths.value.map((item) => item.displayName).join('、')
  return `检测到关键路径（${names}）未挂载到宿主机，容器重建后数据将丢失，请按下表建议配置持久化挂载。`
})

const secondaryRiskPaths = computed(() =>
  (env.value?.criticalPaths ?? []).filter(
    (item) =>
      item.severity !== 'HIGH' && (item.status === 'UNMOUNTED' || item.status === 'ANON_VOLUME')
  )
)

const describeSecondaryRisk = (items: CriticalPathItem[], prefix: string) => {
  const hasConfig = items.some((item) => item.key === 'config')
  const hasLog = items.some((item) => item.key === 'log')

  if (hasConfig && hasLog) {
    return `${prefix}检测到配置文件与日志目录未挂载到宿主机，容器重建后历史日志将不保留。如需修改配置或保留日志，请参考下表挂载。`
  }
  if (hasConfig) {
    return `${prefix}检测到配置文件未挂载到宿主机，容器正使用镜像内置的默认配置。如需修改配置，请参考下表挂载。`
  }
  if (hasLog) {
    return `${prefix}检测到日志目录未挂载到宿主机，容器重建后历史运行日志将不保留。如需保留日志，请参考下表挂载。`
  }

  const names = items.map((item) => item.displayName).join('、')
  return `${prefix}检测到 ${names} 未挂载到宿主机，请参考下表挂载。`
}

const secondaryWarningText = computed(() => {
  const items = secondaryRiskPaths.value
  if (!items.length) return ''

  const db = env.value?.criticalPaths?.find((item) => item.key === 'db')
  const dbSafe = db?.status === 'MOUNTED' || db?.status === 'EXTERNAL_DB'
  const prefix = dbSafe ? '当前数据库已持久化。' : ''

  if (items.some((item) => item.key === 'thumbnail')) {
    const thumbnailRiskText = '容器重建后缩略图会丢失，浏览文件时会逐步重新生成，不影响文件数据。'
    const otherItems = items.filter((item) => item.key !== 'thumbnail')
    if (!otherItems.length) {
      return `${prefix}检测到缩略图缓存目录未挂载到宿主机，${thumbnailRiskText}如需保留缩略图，请参考下表挂载。`
    }
    return `${describeSecondaryRisk(otherItems, prefix)}缩略图缓存目录同样未挂载，${thumbnailRiskText}`
  }
  return describeSecondaryRisk(items, prefix)
})

const dockerUnavailableReason = computed<DockerMetadataUnavailableReason | null>(() => {
  if (!dockerMeta.value || dockerMeta.value.available) return null
  return dockerMeta.value.unavailableReason ?? 'QUERY_FAILED'
})

const dockerNotice = computed(() => {
  switch (dockerUnavailableReason.value) {
    case 'SOCKET_UNAVAILABLE':
      return {
        title: '未挂载 Docker 套接字',
        description: '挂载只读套接字后可查看容器信息。已检测到的关键路径仍显示在下方。',
      }
    case 'CONTAINER_ID_UNRESOLVED':
      return {
        title: '无法识别当前容器',
        description:
          '已挂载 Docker 套接字，但未能从 cgroup、mountinfo 或主机名中识别出当前容器 ID，宿主路径可能显示不完整。',
      }
    default:
      return {
        title: '读取容器信息失败',
        description: dockerMeta.value?.error || '宿主路径可能显示不完整，请刷新仪表盘后重试。',
      }
  }
})

const activeSockTab = ref<'run' | 'compose'>('run')
const SOCK_TAB_OPTIONS = [
  { label: 'docker run', value: 'run' },
  { label: 'docker compose', value: 'compose' },
]

const DOCKER_RUN_SOCK = '-v /var/run/docker.sock:/var/run/docker.sock:ro'
const DOCKER_COMPOSE_SOCK = `volumes:
  - /var/run/docker.sock:/var/run/docker.sock:ro`

const currentSockSnippet = computed(() =>
  activeSockTab.value === 'run' ? DOCKER_RUN_SOCK : DOCKER_COMPOSE_SOCK
)

const containerStatusText = computed(() => {
  const { status, healthStatus, running } = dockerMeta.value ?? {}
  const statusText = status === 'running' || (!status && running) ? '运行中' : status
  return [statusText, healthStatus].filter(Boolean).join(' · ')
})

const containerStatusType = computed(() => {
  const { status, healthStatus, running } = dockerMeta.value ?? {}
  if (healthStatus === 'unhealthy' || status === 'dead') return 'danger'
  if (healthStatus === 'starting' || status === 'restarting') return 'warning'
  return running || status === 'running' ? 'success' : 'neutral'
})

const formatTime = (input?: string | null) => {
  if (!input) return '-'
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) return '-'
  return formatLocalDateTime(date) ?? '-'
}

const refresh = async (manual = false) => {
  if (!manual) return
  await runtimeEnvStore.fetch()
  if (env.value?.inContainer) await dockerMetaStore.fetch()
}

defineExpose({ refresh })

onMounted(async () => {
  const detectedEnv = await runtimeEnvStore.ensureLoaded()
  if (detectedEnv?.inContainer) await dockerMetaStore.ensureLoaded()
  markSectionLoaded('mounts')
})
</script>

<template>
  <AdminDashboardSection
    v-if="env?.inContainer !== false"
    id="mounts"
    class="min-w-0 scroll-mt-6"
    title="容器与挂载"
  >
    <div v-if="!env">
      <div
        v-if="envError"
        role="status"
        class="flex flex-wrap items-center justify-between gap-3 rounded-zf-md bg-warning-soft p-3 text-sm text-warning"
      >
        <div>
          <p class="font-semibold">运行环境读取失败</p>
          <p class="mt-0.5 text-xs">暂时无法判断容器挂载状态：{{ envError }}</p>
        </div>
        <el-button size="small" :loading="envLoading" @click="refresh(true)">重新检测</el-button>
      </div>
      <div v-else class="animate-pulse space-y-5" aria-hidden="true">
        <div class="h-28 rounded-zf-lg bg-zf-tile" />
        <div class="h-36 rounded-zf-lg bg-zf-tile" />
      </div>
    </div>

    <template v-else>
      <div
        v-if="!dockerMeta"
        class="h-28 animate-pulse rounded-zf-lg bg-zf-tile"
        aria-hidden="true"
      />

      <div v-else-if="dockerMeta.available" class="border-b border-border-light pb-5">
        <div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div class="flex min-w-0 grow basis-44 items-start gap-3">
            <span
              class="zf-icon-tile zf-icon-tile--base zf-icon-tile--primary shadow-none"
              aria-hidden="true"
            >
              <i-mdi-docker class="h-5 w-5" />
            </span>
            <div class="min-w-0">
              <h3 class="break-words text-lg font-semibold leading-tight text-primary sm:text-xl">
                {{ dockerMeta.image || '容器镜像未知' }}
              </h3>
              <p
                v-if="dockerMeta.containerName || dockerMeta.containerId"
                class="mt-1 flex flex-wrap items-baseline gap-x-2 break-words text-sm leading-5 text-secondary"
              >
                <span v-if="dockerMeta.containerName" class="min-w-0">{{
                  dockerMeta.containerName
                }}</span>
                <code v-if="dockerMeta.containerId" :title="dockerMeta.containerId">{{
                  dockerMeta.containerId.slice(0, 12)
                }}</code>
              </p>
            </div>
          </div>
          <ZStatusBadge
            v-if="containerStatusText"
            class="mt-0.5 shrink-0"
            :type="containerStatusType"
            dot
          >
            {{ containerStatusText }}
          </ZStatusBadge>
        </div>
        <dl
          class="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 text-sm leading-5"
          :class="dockerMeta.socketPath ? 'md:grid-cols-3 xl:grid-cols-5' : 'md:grid-cols-4'"
        >
          <div>
            <dt class="text-xs text-secondary">运行环境</dt>
            <dd class="mt-0.5 break-words text-primary">{{ env.runtime || 'Docker' }}</dd>
          </div>
          <div>
            <dt class="text-xs text-secondary">重启策略</dt>
            <dd class="mt-0.5 break-words font-medium text-primary">
              {{ dockerMeta.restartPolicy || '-' }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-secondary">启动时间</dt>
            <dd class="mt-0.5 font-medium tabular-nums text-primary">
              {{ formatTime(dockerMeta.startedAt) }}
            </dd>
          </div>
          <div>
            <dt class="text-xs text-secondary">创建时间</dt>
            <dd class="mt-0.5 font-medium tabular-nums text-primary">
              {{ formatTime(dockerMeta.created) }}
            </dd>
          </div>
          <div v-if="dockerMeta.socketPath" class="col-span-2 md:col-span-1">
            <dt class="text-xs text-secondary">Socket</dt>
            <dd class="mt-0.5 break-all text-primary">
              <code>{{ dockerMeta.socketPath }}</code>
            </dd>
          </div>
        </dl>
      </div>

      <div v-else class="rounded-zf-lg bg-zf-tile p-3 sm:p-4">
        <p class="text-sm font-semibold text-primary">{{ dockerNotice.title }}</p>
        <p class="mt-0.5 break-words text-xs text-secondary">{{ dockerNotice.description }}</p>

        <div v-if="dockerUnavailableReason === 'SOCKET_UNAVAILABLE'" class="mt-4 space-y-2">
          <ZFilterSegment
            :model-value="activeSockTab"
            :options="SOCK_TAB_OPTIONS"
            :responsive="false"
            aria-label="挂载命令格式"
            @update:model-value="(value) => (activeSockTab = value as typeof activeSockTab)"
          />

          <div class="flex items-start gap-2">
            <pre
              class="min-w-0 flex-1 overflow-x-auto rounded-zf-md bg-zf-hover px-3 py-2 font-mono text-xs text-regular"
            ><code>{{ currentSockSnippet }}</code></pre>
            <ZCopyButton :text="currentSockSnippet" label="挂载参数" />
          </div>

          <p class="text-xs text-secondary">
            {{
              activeSockTab === 'run'
                ? '追加到启动命令并重建容器后生效。'
                : '添加到服务的 volumes 配置中，重建容器后生效。'
            }}
          </p>
        </div>
      </div>

      <div class="mt-5">
        <h3 class="mb-3 text-sm font-semibold text-primary">挂载映射与关键路径</h3>
        <p
          v-if="hasHighRisk"
          class="mb-3 flex items-start gap-2 rounded-zf-md bg-danger-soft px-3 py-2.5 text-sm text-danger"
          role="status"
        >
          <i-heroicons-exclamation-triangle class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{{ highRiskText }}</span>
        </p>
        <p
          v-else-if="secondaryWarningText"
          class="mb-3 flex items-start gap-2 rounded-zf-md bg-warning-soft px-3 py-2.5 text-sm text-warning"
          role="status"
        >
          <i-heroicons-information-circle class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{{ secondaryWarningText }}</span>
        </p>

        <p class="mb-2 text-xs text-secondary lg:hidden">左右滑动查看完整表格</p>
        <RuntimeMountTable flat :env="env" :docker-meta="dockerMeta" :loading="envLoading" />
      </div>
    </template>
  </AdminDashboardSection>
</template>
