<script setup lang="ts">
import type { Component } from 'vue'
import CircleStackIcon from '~icons/heroicons/circle-stack'
import UsersIcon from '~icons/heroicons/users'
import ShareIcon from '~icons/heroicons/share'
import LinkIcon from '~icons/heroicons/link'
import useDashboardFirstLoad from '~/composables/admin/dashboard/useDashboardFirstLoad'
import useDashboardChartColors from '~/composables/admin/dashboard/useDashboardChartColors'
import type { KpiChartColorKey } from '~/composables/admin/dashboard/useDashboardChartColors'
import ResourceTrendSection from '~/pages/admin/dashboard/components/ResourceTrendSection.vue'
import type { DashboardOverview, KpiDetail } from '~/api/admin/dashboard'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'

const props = defineProps<{
  overview: DashboardOverview | null
  loading: boolean
  kpiDetail: KpiDetail | null
}>()

const { markSectionLoaded } = useDashboardFirstLoad()

let kpiMarked = false
watch(
  () => props.loading,
  (loading) => {
    if (kpiMarked || loading) return
    kpiMarked = true
    markSectionLoaded('kpi')
  },
  { immediate: true }
)

const { chartColors } = useDashboardChartColors()

interface KpiItem {
  key: keyof DashboardOverview
  title: string
  href: string
  colorKey: KpiChartColorKey
  sub: (d: KpiDetail | null) => string
  icon: Component
}

const items: KpiItem[] = [
  {
    key: 'storageCount',
    title: '存储源总数',
    href: '/admin/storage-list',
    colorKey: 'storage',
    icon: CircleStackIcon,
    sub: (d) => (d ? `启用 ${d.storageEnabledCount} · 禁用 ${d.storageDisabledCount}` : ''),
  },
  {
    key: 'userCount',
    title: '用户总数',
    href: '/admin/user-list',
    colorKey: 'user',
    icon: UsersIcon,
    sub: (d) => (d ? `近 7 日新增 ${d.userWeeklyNewCount}` : ''),
  },
  {
    key: 'shareCount',
    title: '分享总数',
    href: '/admin/share-link',
    colorKey: 'share',
    icon: ShareIcon,
    sub: (d) => (d ? `当前有效 ${d.shareValidCount}` : ''),
  },
  {
    key: 'shortLinkCount',
    title: '短链总数',
    href: '/admin/download-link',
    colorKey: 'short',
    icon: LinkIcon,
    sub: (d) => (d ? `今日新增 ${d.shortTodayNewCount}` : ''),
  },
]

const initialLoading = computed(() => props.loading && !props.overview)
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <router-link v-for="item in items" :key="item.key" :to="item.href" class="block min-w-0">
        <ZDataCard interactive padding="md" rounded="xl" class="h-full">
          <div class="flex items-center gap-1.5 sm:gap-2">
            <span
              class="h-2 w-2 shrink-0 rounded-full"
              :style="{ backgroundColor: chartColors[item.colorKey] }"
            />
            <span class="truncate text-sm text-secondary">{{ item.title }}</span>
            <component
              :is="item.icon"
              class="ml-auto h-4 w-4 shrink-0 text-secondary"
              aria-hidden="true"
            />
          </div>
          <div
            v-if="initialLoading"
            class="mt-3 h-8 w-24 animate-pulse rounded-zf-sm bg-zf-hover"
          />
          <div
            v-else-if="overview && overview[item.key] != null"
            v-count="overview[item.key]"
            class="mt-2 break-all text-2xl font-semibold tabular-nums leading-9 text-primary"
          />
          <div v-else class="mt-2 text-2xl leading-9 text-placeholder">—</div>
          <div
            v-if="initialLoading"
            class="mt-2 h-4 w-32 max-w-full animate-pulse rounded-zf-sm bg-zf-hover"
          />
          <div v-else class="mt-1.5 truncate text-xs text-secondary" :title="item.sub(kpiDetail)">
            {{ item.sub(kpiDetail) || '\u00A0' }}
          </div>
        </ZDataCard>
      </router-link>

      <ExtensionSlot name="admin.dashboard.kpi-cards" :initial-loading="initialLoading" />
    </div>

    <ResourceTrendSection :kpi-detail="kpiDetail" :loading="loading" />
  </div>
</template>
