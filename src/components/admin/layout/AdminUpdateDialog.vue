<template>
  <ZDialog
    v-model="visible"
    close-on-click-modal
    :title="
      showFeatures && releases.length === 1 ? `ZFile ${releases[0].version} 新特性` : '版本更新'
    "
    size="md"
    dialog-class="zf-dialog-max-w-95"
    append-to-body
    @closed="navigateToFeature"
  >
    <ZFilterSegment
      v-if="releases.length"
      v-model="tab"
      class="mb-4"
      aria-label="版本信息"
      :options="tabs"
    />
    <div
      :key="tab"
      :class="releases.length ? 'max-h-[60vh]' : 'max-h-[68vh]'"
      class="overflow-y-auto pr-1"
      data-dialog-scroll
    >
      <AdminReleaseGuide v-if="showFeatures" :releases="releases" @navigate="selectFeature" />
      <div v-else-if="loading" class="space-y-4 py-2">
        <el-skeleton :rows="7" animated />
      </div>

      <div v-else-if="error" class="flex flex-col items-center px-4 py-10 text-center">
        <div
          class="flex h-11 w-11 items-center justify-center rounded-full bg-danger-soft text-danger"
        >
          <i-heroicons-exclamation-triangle class="h-5 w-5" />
        </div>
        <div class="mt-3 text-base font-medium text-primary">暂时无法检测更新</div>
        <div class="mt-1.5 max-w-md text-sm leading-6 text-secondary">{{ error }}</div>
      </div>

      <div v-else-if="info" class="space-y-5">
        <div
          class="flex flex-wrap items-center gap-3 rounded-zf-md border px-4 py-3"
          :class="statusMeta.bannerClass"
        >
          <div
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-zf-md"
            :class="statusMeta.iconClass"
            aria-hidden="true"
          >
            <i-heroicons-rocket-launch v-if="statusKind === 'update'" class="h-5 w-5" />
            <i-heroicons-check-badge v-else-if="statusKind === 'latest'" class="h-5 w-5" />
            <i-heroicons-arrow-trending-up v-else-if="statusKind === 'ahead'" class="h-5 w-5" />
            <i-heroicons-information-circle v-else class="h-5 w-5" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-sm font-semibold text-primary">{{ statusTitle }}</div>
            <div
              class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-5 text-secondary"
            >
              <span>{{ statusDescription }}</span>
              <span
                v-if="info.releaseDate"
                class="inline-flex items-center gap-1 whitespace-nowrap text-placeholder"
              >
                <i-heroicons-calendar-days class="h-3.5 w-3.5" aria-hidden="true" />
                发布日期 {{ info.releaseDate }}
              </span>
            </div>
          </div>
          <span
            v-if="statusKind === 'update'"
            class="rounded-full bg-zp px-2 py-0.5 text-xs font-semibold text-on-zp shadow-sm"
          >
            NEW
          </span>
        </div>

        <div v-if="info.title || info.summary">
          <h3 class="text-base font-semibold text-primary">
            {{ info.title || `ZFile ${info.latestVersion}` }}
          </h3>
          <p v-if="info.summary" class="mt-1 text-sm leading-6 text-regular">
            {{ info.summary }}
          </p>
        </div>

        <div v-if="sectionViews.length" class="space-y-6">
          <section v-for="{ section, tone } in sectionViews" :key="section.title">
            <div class="flex items-center gap-2">
              <div
                class="flex h-6 w-6 items-center justify-center rounded-zf-sm"
                :class="tone.tileClass"
                aria-hidden="true"
              >
                <i-heroicons-sparkles v-if="tone.icon === 'feature'" class="h-3.5 w-3.5" />
                <i-heroicons-adjustments-horizontal
                  v-else-if="tone.icon === 'optimization'"
                  class="h-3.5 w-3.5"
                />
                <i-heroicons-wrench-screwdriver
                  v-else-if="tone.icon === 'fix'"
                  class="h-3.5 w-3.5"
                />
                <i-heroicons-shield-check
                  v-else-if="tone.icon === 'security'"
                  class="h-3.5 w-3.5"
                />
                <i-heroicons-exclamation-triangle
                  v-else-if="tone.icon === 'breaking'"
                  class="h-3.5 w-3.5"
                />
                <i-heroicons-star v-else-if="tone.icon === 'pro'" class="h-3.5 w-3.5" />
                <i-heroicons-information-circle v-else class="h-3.5 w-3.5" />
              </div>
              <h4 class="text-sm font-semibold text-primary">{{ section.title }}</h4>
              <span
                class="rounded-full border border-border-light bg-zf-tile px-1.5 text-xs tabular-nums text-placeholder"
              >
                {{ sectionItemCount(section) }}
              </span>
            </div>
            <ul class="mt-2 space-y-2 pl-1 text-sm leading-6 text-regular">
              <li
                v-for="item in isProEdition ? section.proItems || [] : []"
                :key="`pro-${item}`"
                class="flex items-start gap-2"
              >
                <span
                  class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                  :class="tone.dotClass"
                  aria-hidden="true"
                />
                <span class="min-w-0">
                  {{ item }}
                  <ProBadge />
                </span>
              </li>
              <li v-for="item in section.items || []" :key="item" class="flex items-start gap-2">
                <span
                  class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                  :class="tone.dotClass"
                  aria-hidden="true"
                />
                <span class="min-w-0">{{ item }}</span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>

    <template #footer>
      <div v-if="showFeatures" class="zf-btn-row flex items-center justify-between gap-2">
        <el-button link type="primary" @click="tab = 'log'">查看更新日志</el-button>
        <el-button type="primary" @click="visible = false">知道了</el-button>
      </div>
      <div v-else class="flex flex-wrap justify-end gap-2">
        <el-button v-if="error" :loading="loading" @click="emit('retry')">重新检测</el-button>
        <el-button v-if="info?.changelogUrl" @click="openUrl(info.changelogUrl)">
          <span class="inline-flex items-center gap-1">
            完整更新日志
            <i-heroicons-arrow-top-right-on-square class="h-3.5 w-3.5" />
          </span>
        </el-button>
        <el-button
          v-if="info?.updateAvailable && info.downloadUrl"
          type="primary"
          @click="openUrl(info.downloadUrl)"
        >
          查看升级方式
        </el-button>
        <el-button v-if="!info?.updateAvailable" type="primary" @click="visible = false">
          <span class="inline-flex items-center gap-1">
            <i-heroicons-check class="h-4 w-4" />
            知道了
          </span>
        </el-button>
      </div>
    </template>
  </ZDialog>
  <AdminLocateHint v-if="hint" v-bind="hint" @close="clear" />
</template>

<script setup lang="ts">
import { isNavigationFailure, NavigationFailureType, useRoute, useRouter } from 'vue-router'
import type { Ref } from 'vue'
import { openPage } from '~/utils'
import AdminReleaseGuide from './AdminReleaseGuide.vue'
import AdminLocateHint from '~/components/admin/shared/AdminLocateHint.vue'
import useAdminLocate from '~/composables/admin/useAdminLocate'
import type { ReleaseFeature, ReleaseGuide } from '~/types/admin/release-guide'
import type { UpdateCheckResult, UpdateSection } from '~/api/admin/admin-update'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import useEdition from '~/composables/useEdition'

type UpdateStatusKind = 'update' | 'latest' | 'ahead' | 'incomparable'
type SectionIcon = 'feature' | 'optimization' | 'fix' | 'security' | 'breaking' | 'pro' | 'info'

interface SectionTone {
  icon: SectionIcon
  dotClass: string
  tileClass: string
}

const { isProEdition } = useEdition()

const props = defineProps<{
  modelValue: boolean
  releases: ReleaseGuide[]
  initialTab: 'features' | 'log'
  loading: boolean
  info: UpdateCheckResult | null
  error: string
}>()

const emit = defineEmits<{
  (_e: 'update:modelValue', _value: boolean): void
  (_e: 'retry'): void
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const tabs = [
  { label: '版本新特性', value: 'features' },
  { label: '更新日志', value: 'log' },
]
const tab = ref(props.initialTab)
const showFeatures = computed(() => props.releases.length > 0 && tab.value === 'features')
const router = useRouter()
const route = useRoute()
const container = inject<Ref<HTMLElement | null>>('adminScrollContainerRef', ref(null))
const { hint, locate, clear } = useAdminLocate(container)
let pendingFeature: ReleaseFeature | undefined

watch(() => route.fullPath, clear)
watch(visible, (open) => {
  if (open) {
    clear()
    pendingFeature = undefined
    tab.value = props.initialTab
  }
})

function selectFeature(feature: ReleaseFeature) {
  pendingFeature = feature
  visible.value = false
}

async function navigateToFeature() {
  const feature = pendingFeature
  pendingFeature = undefined
  if (!feature) return
  const failure = await router.push({ path: feature.path, query: feature.query })
  if (failure && !isNavigationFailure(failure, NavigationFailureType.duplicated)) return
  if (visible.value || route.path !== feature.path) return
  locate(() => container.value?.querySelector<HTMLElement>(feature.selector), {
    message: feature.hint,
  })
}

const statusKind = computed<UpdateStatusKind>(() => {
  if (!props.info?.versionComparable) return 'incomparable'
  if (props.info.currentVersionAhead) return 'ahead'
  return props.info.updateAvailable ? 'update' : 'latest'
})

const statusTitle = computed(() => {
  if (!props.info?.versionComparable) return '已获取最新版本信息，但当前运行版本无法比较'
  if (props.info.currentVersionAhead) return '当前版本高于最新版本'
  return props.info.updateAvailable ? `发现新版本 ${props.info.latestVersion}` : '当前已是最新版本'
})

const statusDescription = computed(() => {
  if (!props.info) return ''
  const currentVersion = props.info.currentVersion || 'unknown'
  if (!props.info.versionComparable) {
    return `当前版本 ${currentVersion}，请查看当前构建信息或直接阅读完整更新日志。`
  }
  if (props.info.currentVersionAhead) {
    return `当前版本 ${currentVersion}，最新版本为 ${props.info.latestVersion}。`
  }
  return props.info.updateAvailable
    ? `当前版本 ${currentVersion}，建议阅读更新内容后安排升级。`
    : `当前版本 ${currentVersion}，暂时无需升级。`
})

const statusMeta = computed(() => {
  switch (statusKind.value) {
    case 'update':
      return {
        bannerClass: 'border-zp/25 bg-gradient-to-r from-zp/10 to-transparent',
        iconClass: 'bg-zp/15 text-zp',
      }
    case 'latest':
      return {
        bannerClass: 'border-border-light bg-success-soft',
        iconClass: 'bg-success-soft text-success',
      }
    default:
      return {
        bannerClass: 'border-border-light bg-info-soft',
        iconClass: 'bg-info-soft text-info',
      }
  }
})

const sectionTonePresets: Record<SectionIcon, SectionTone> = {
  feature: {
    icon: 'feature',
    dotClass: 'bg-success',
    tileClass: 'bg-success-soft text-success',
  },
  optimization: {
    icon: 'optimization',
    dotClass: 'bg-zp',
    tileClass: 'bg-zp/10 text-zp',
  },
  fix: {
    icon: 'fix',
    dotClass: 'bg-warning',
    tileClass: 'bg-warning-soft text-warning',
  },
  security: {
    icon: 'security',
    dotClass: 'bg-info',
    tileClass: 'bg-info-soft text-info',
  },
  breaking: {
    icon: 'breaking',
    dotClass: 'bg-danger',
    tileClass: 'bg-danger-soft text-danger',
  },
  pro: {
    icon: 'pro',
    dotClass: 'bg-warning',
    tileClass: 'bg-warning-soft text-warning',
  },
  info: {
    icon: 'info',
    dotClass: 'bg-info',
    tileClass: 'bg-info-soft text-info',
  },
}

// 更新协议只提供分组标题；按文档站当前及历史分类识别，未知分类保持中性展示。
const sectionKindRules: Array<[RegExp, SectionIcon]> = [
  [/不兼容|破坏性/i, 'breaking'],
  [/安全/i, 'security'],
  [/\bbug\b|修复|问题/i, 'fix'],
  [/优化|改进|提升|性能|体验/i, 'optimization'],
  [/新功能|新增/i, 'feature'],
  [/捐赠版|\bpro\b/i, 'pro'],
]

const resolveSectionTone = (title: string): SectionTone => {
  const matchedKind = sectionKindRules.find(([pattern]) => pattern.test(title))?.[1] ?? 'info'
  return sectionTonePresets[matchedKind]
}

const sectionViews = computed(() => {
  return (props.info?.sections || []).map((section) => ({
    section,
    tone: resolveSectionTone(section.title),
  }))
})

const sectionItemCount = (section: UpdateSection) => {
  let count = section.items?.length || 0
  if (isProEdition) count += section.proItems?.length || 0
  return count
}

const openUrl = (url: string) => {
  openPage(url)
}
</script>
