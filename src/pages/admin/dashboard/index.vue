<route lang="yaml">
meta:
  layout: admin
  name: 仪表盘
</route>

<script setup lang="ts">
import KpiOverviewCards from '~/pages/admin/dashboard/components/KpiOverviewCards.vue'
import RealtimeMonitorSection from '~/pages/admin/dashboard/components/RealtimeMonitorSection.vue'
import SecuritySection from '~/pages/admin/dashboard/components/SecuritySection.vue'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import { getExtensionContributions, getSlotComponents } from '~/extensions/registry'
import RuntimeMountsSection from '~/pages/admin/dashboard/components/RuntimeMountsSection.vue'
import SystemInfoSection from '~/pages/admin/dashboard/components/SystemInfoSection.vue'
import AdminDashboardSection from '~/components/admin/shared/AdminDashboardSection.vue'
import useDarks from '~/composables/useDarks'
import useDashboardData from '~/composables/admin/dashboard/useDashboardData'
import useDashboardFirstLoad from '~/composables/admin/dashboard/useDashboardFirstLoad'
import useDashboardSort from '~/composables/admin/dashboard/useDashboardSort'

useDarks()

const dashboardData = useDashboardData()
const {
  overview,
  loading,
  kpiDetail,
  securityOverview,
  securityLoading,
  failures,
  allFailed,
  updatedAt,
  refresh,
} = dashboardData

const isPaused = ref(false)
const pageVisible = ref(!document.hidden)
const refreshInterval = ref(10)
const refreshOptions = [5, 10, 30, 60]
const countdown = ref(refreshInterval.value)
const refreshing = ref(false)

const { firstLoading, markAllSectionsLoaded } = useDashboardFirstLoad()

interface RefreshableSection {
  refresh?: (_manual?: boolean) => void | Promise<void>
}

const extensionSections = new Map(
  getExtensionContributions('dashboardSections').map(({ section, component }) => [
    section.id,
    markRaw(component),
  ])
)
const sectionRefs = new Map<string, RefreshableSection>()
const setSectionRef = (id: string) => (el: unknown) => {
  const section = el as RefreshableSection | null
  if (section) sectionRefs.set(id, section)
  else sectionRefs.delete(id)
}

const refreshSections = async (manual: boolean) => {
  await Promise.allSettled(
    ['monitor', ...extensionSections.keys(), 'mounts', 'system'].map((id) =>
      sectionRefs.get(id)?.refresh?.(manual)
    )
  )
}

// 各区块在骨架期间已自行首载，首次刷新只拉取仪表盘自身数据
const doRefresh = async ({ includeSections = true, manual = false } = {}) => {
  if (refreshing.value) return
  refreshing.value = true
  try {
    await Promise.allSettled(includeSections ? [refresh(), refreshSections(manual)] : [refresh()])
    countdown.value = refreshInterval.value
  } finally {
    refreshing.value = false
  }
}

const togglePause = () => {
  isPaused.value = !isPaused.value
  if (!isPaused.value) countdown.value = refreshInterval.value
}

const changeInterval = (value: number) => {
  refreshInterval.value = value
  countdown.value = value
}

const kpiSkeletonCount = 4 + getSlotComponents('admin.dashboard.kpi-cards').length

let timer: number | undefined
let skeletonFallback: number | undefined
const onVisibilityChange = () => {
  pageVisible.value = !document.hidden
  if (pageVisible.value) countdown.value = refreshInterval.value
}
onMounted(() => {
  void doRefresh({ includeSections: false })
  timer = window.setInterval(() => {
    if (refreshing.value || isPaused.value || !pageVisible.value) return
    if (--countdown.value <= 0) doRefresh()
  }, 1000)
  skeletonFallback = window.setTimeout(markAllSectionsLoaded, 3000)
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
  if (skeletonFallback) clearTimeout(skeletonFallback)
  document.removeEventListener('visibilitychange', onVisibilityChange)
})

const dashboardSort = useDashboardSort()
const { sections } = dashboardSort

// 深链接目标区块在骨架和异步数据就绪后才会进入 DOM。
import { getScrollBehavior } from '~/utils/motion'

const route = useRoute()
const scrollToHash = () => {
  if (!route.hash) return
  const tryScroll = (remaining: number) => {
    const el = document.querySelector(route.hash)
    if (el) {
      el.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' })
    } else if (remaining > 0) {
      requestAnimationFrame(() => tryScroll(remaining - 1))
    }
  }
  tryScroll(120)
}
onMounted(scrollToHash)
</script>

<template>
  <div class="relative min-h-full p-4 sm:p-0">
    <div class="relative space-y-4 pb-12">
      <AdminPageHeader title="仪表盘">
        <template #action>
          <div class="flex flex-wrap items-center gap-2 text-xs text-secondary">
            <span v-if="refreshing || !isPaused" class="flex items-center gap-1">
              <span class="relative flex h-1.5 w-1.5">
                <span
                  class="absolute inline-flex h-full w-full rounded-full bg-success opacity-60 motion-safe:animate-ping"
                />
                <span class="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
              </span>
              <span v-if="refreshing">刷新中</span>
              <span v-else
                >实时 · <span class="inline-block w-[2ch] text-right">{{ countdown }}</span
                >s 后刷新</span
              >
            </span>
            <span v-else class="flex items-center gap-1">
              <span class="h-1.5 w-1.5 rounded-full bg-border" />已暂停
            </span>
            <span v-if="failures.length" class="text-warning">{{
              allFailed ? '统计读取失败' : '统计部分更新'
            }}</span>
            <span v-else-if="updatedAt">· 统计更新于 {{ updatedAt }}</span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <ExtensionSlot name="admin.dashboard.actions" :dashboard-sort="dashboardSort" />

            <div
              class="flex h-[var(--el-component-size)] rounded-zf-md border border-border bg-surface"
            >
              <el-select
                :model-value="refreshInterval"
                aria-label="自动刷新间隔"
                class="zf-dashboard-interval-select w-20"
                :disabled="refreshing"
                @change="changeInterval"
              >
                <el-option v-for="s in refreshOptions" :key="s" :label="`${s}s`" :value="s" />
              </el-select>
              <button
                type="button"
                :title="isPaused ? '继续自动刷新' : '暂停自动刷新'"
                :aria-label="isPaused ? '继续自动刷新' : '暂停自动刷新'"
                :disabled="refreshing"
                class="flex aspect-square shrink-0 items-center justify-center rounded-r-zf-md border-l border-border text-secondary transition hover:text-regular focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                :class="{ 'cursor-not-allowed opacity-60': refreshing }"
                @click="togglePause"
              >
                <i-heroicons-pause-solid v-if="!isPaused" class="h-3.5 w-3.5" />
                <i-heroicons-play-solid v-else class="h-3.5 w-3.5" />
              </button>
            </div>

            <el-button
              :title="refreshing ? '刷新中' : '立即刷新'"
              :disabled="refreshing"
              @click="doRefresh({ manual: true })"
            >
              <i-heroicons-arrow-path
                class="mr-1.5 h-3.5 w-3.5"
                :class="{ 'animate-spin': refreshing }"
              />
              刷新
            </el-button>
          </div>
        </template>
      </AdminPageHeader>

      <template v-if="firstLoading">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          <div
            v-for="i in kpiSkeletonCount"
            :key="i"
            class="animate-pulse rounded-zf-xl border border-zf-edge bg-surface p-5 shadow-zf-card"
          >
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <div class="h-2 w-2 rounded-full bg-zf-hover" />
                  <div class="h-3 w-14 rounded-zf-sm bg-zf-hover" />
                </div>
                <div class="mt-3 h-8 w-20 rounded-zf-sm bg-zf-hover" />
                <div class="mt-2.5 h-3 w-24 rounded-zf-sm bg-zf-hover" />
              </div>
              <div class="h-14 w-20 shrink-0 rounded-zf-sm bg-zf-hover sm:w-24 xl:w-28" />
            </div>
          </div>
        </div>
        <div
          class="animate-pulse rounded-zf-xl border border-zf-edge bg-surface p-5 shadow-zf-card sm:p-6"
        >
          <div class="mb-5 flex items-start justify-between gap-3">
            <div>
              <div class="flex h-5 items-center">
                <div class="h-3.5 w-24 rounded-zf-sm bg-zf-hover" />
              </div>
              <div class="mt-0.5 flex h-4 items-center">
                <div class="h-3 w-48 rounded-zf-sm bg-zf-hover" />
              </div>
            </div>
            <div class="h-7 w-7 rounded-zf-md bg-zf-hover" />
          </div>
          <div class="h-[280px] rounded-zf-lg bg-zf-hover" />
        </div>
        <div
          v-for="i in 2"
          :key="`row-${i}`"
          class="animate-pulse rounded-zf-xl border border-zf-edge bg-surface p-5 shadow-zf-card"
        >
          <div class="flex items-center justify-between">
            <div class="h-4 w-28 rounded-zf-sm bg-zf-hover" />
            <div class="h-4 w-16 rounded-zf-sm bg-zf-hover" />
          </div>
          <div class="mt-4 h-24 rounded-zf-md bg-zf-hover" />
        </div>
      </template>

      <div v-show="!firstLoading" class="space-y-4">
        <div v-for="block in sections" :key="block.id">
          <div
            v-for="failure in failures.filter((item) => item.section === block.id)"
            :key="failure.label"
            role="status"
            class="mb-2 flex flex-wrap items-center gap-2 text-xs text-secondary"
          >
            <span
              >{{ failure.label }}读取失败<span v-if="failure.updatedAt">
                · 上次成功 {{ failure.updatedAt }}</span
              ></span
            >
            <button
              type="button"
              class="text-zp hover:underline"
              :disabled="refreshing"
              @click="doRefresh({ manual: true })"
            >
              重试
            </button>
          </div>
          <section v-if="block.id === 'kpi'" :id="block.id">
            <KpiOverviewCards :overview="overview" :loading="loading" :kpi-detail="kpiDetail" />
          </section>

          <RealtimeMonitorSection
            v-else-if="block.id === 'monitor'"
            :ref="setSectionRef(block.id)"
            :paused="isPaused || !pageVisible"
            :refresh-interval="refreshInterval"
          />

          <SecuritySection
            v-else-if="block.id === 'security'"
            :data="securityOverview"
            :loading="securityLoading"
          />

          <component
            :is="extensionSections.get(block.id)"
            v-else-if="extensionSections.has(block.id)"
            :ref="setSectionRef(block.id)"
            data-admin-search-extension="dashboardSections"
          />

          <RuntimeMountsSection v-else-if="block.id === 'mounts'" :ref="setSectionRef(block.id)" />

          <SystemInfoSection v-else-if="block.id === 'system'" :ref="setSectionRef(block.id)" />

          <AdminDashboardSection v-else :id="block.id" rounded="xl" :title="block.name">
            <div class="text-xs text-placeholder">暂无内容</div>
          </AdminDashboardSection>
        </div>
      </div>
    </div>

    <ExtensionSlot name="admin.dashboard.dialogs" :dashboard-sort="dashboardSort" />
  </div>
</template>

<style scoped>
.zf-dashboard-interval-select :deep(.el-select__wrapper) {
  border: none;
  box-shadow: none;
  background: transparent;
  height: 100%;
  min-height: 0;
}
</style>
