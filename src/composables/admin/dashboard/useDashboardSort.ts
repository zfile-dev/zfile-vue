import { demoSite, resolveDemoMode } from '~/api/home/site-config'
import { readDemoValue, writeDemoValue } from '~/utils/demo-site'
import type { Component } from 'vue'
import Sortable from 'sortablejs'
import ChartBarIcon from '~icons/heroicons/chart-bar'
import CpuChipIcon from '~icons/heroicons/cpu-chip'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import ServerStackIcon from '~icons/heroicons/server-stack'
import InformationCircleIcon from '~icons/heroicons/information-circle'
import { CHART_PALETTE } from '~/constant/chart-colors'
import { isMobile } from '~/utils'
import { updateDashboardOrderReq } from '~/api/admin/dashboard'
import useRuntimeEnvStore from '~/stores/runtime-env'
import useStorageConfigStore from '~/stores/storage-config'
import { getExtensionContributions } from '~/extensions/registry'

export interface DashboardSection {
  id: string
  name: string
  desc: string
  icon: Component
  color: string
}

interface SortableLike {
  destroy: () => void
}

const CORE_SECTIONS: DashboardSection[] = [
  {
    id: 'kpi',
    name: '资源概览',
    desc: '资源统计与新增趋势',
    icon: markRaw(ChartBarIcon),
    color: CHART_PALETTE.indigo,
  },
  {
    id: 'monitor',
    name: '系统监控',
    desc: '系统资源与运行指标',
    icon: markRaw(CpuChipIcon),
    color: CHART_PALETTE.emerald,
  },
  {
    id: 'security',
    name: '安全概览',
    desc: '登录、会话与审计',
    icon: markRaw(ShieldCheckIcon),
    color: CHART_PALETTE.amber,
  },
  {
    id: 'mounts',
    name: '容器与挂载',
    desc: '挂载检查与容器元数据',
    icon: markRaw(ServerStackIcon),
    color: CHART_PALETTE.violet,
  },
  {
    id: 'system',
    name: '系统信息',
    desc: 'DNS 状态与版本信息',
    icon: markRaw(InformationCircleIcon),
    color: CHART_PALETTE.slate,
  },
]

export function getDefaultSections(): DashboardSection[] {
  const sections = [...CORE_SECTIONS]
  for (const { section, after } of getExtensionContributions('dashboardSections')) {
    const index = sections.findIndex((item) => item.id === after)
    sections.splice(index < 0 ? sections.length : index + 1, 0, section)
  }
  return sections
}

/** 保留已知区块的已存顺序，忽略重复和未知 ID，缺失区块按默认顺序追加。 */
function reconcileSections(order?: string[]): DashboardSection[] {
  const defaultSections = getDefaultSections()
  const known = new Map(defaultSections.map((s) => [s.id, s]))
  const result: DashboardSection[] = []
  const used = new Set<string>()

  for (const id of order || []) {
    const section = known.get(id)
    if (section && !used.has(id)) {
      result.push(section)
      used.add(id)
    }
  }
  for (const section of defaultSections) {
    if (!used.has(section.id)) {
      result.push(section)
      used.add(section.id)
    }
  }
  return result
}

export default function useDashboardSort() {
  const toast = useToast()
  const storageConfigStore = useStorageConfigStore()
  const runtimeEnvStore = useRuntimeEnvStore()

  const sections = ref<DashboardSection[]>(
    reconcileSections(storageConfigStore.globalConfig.dashboardSectionOrder)
  )
  const visibleSections = computed(() =>
    sections.value.filter(
      (section) => section.id !== 'mounts' || runtimeEnvStore.env?.inContainer !== false
    )
  )
  watch(
    [demoSite, () => storageConfigStore.globalConfig.dashboardSectionOrder],
    ([demo, order]) => {
      sections.value = reconcileSections(demo ? readDemoValue('dashboard-order', order) : order)
    },
    { immediate: true }
  )
  const sortOpen = ref(false)

  let sortableIns: SortableLike | null = null

  const destroySortable = () => {
    if (!sortableIns) return
    sortableIns.destroy()
    sortableIns = null
  }

  const persistOrder = async () => {
    const order = sections.value.map((s) => s.id)
    try {
      if (await resolveDemoMode()) writeDemoValue('dashboard-order', order)
      else await updateDashboardOrderReq(order)
      storageConfigStore.globalConfig.dashboardSectionOrder = order
      toast.success('布局已保存')
    } catch {
      // 全局拦截器已提示，无需重复 toast
    }
  }

  const createSortable = (el: HTMLElement | null | undefined) => {
    if (!el) return
    destroySortable()
    sortableIns = Sortable.create(el, {
      draggable: '[data-dashboard-sort-item]',
      handle: '[data-dashboard-sort-handle]',
      animation: 150,
      delay: isMobile.value ? 300 : 0,
      onEnd: (e) => {
        const visible = visibleSections.value
        const source = visible[e.oldIndex ?? -1]
        const destination = visible[e.newIndex ?? -1]
        const oldIndex = sections.value.findIndex((section) => section.id === source?.id)
        const newIndex = sections.value.findIndex((section) => section.id === destination?.id)
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return
        // sortablejs 只改 DOM，必须 splice 同步 Vue 数组，否则后续 diff 错乱
        const target = sections.value.splice(oldIndex, 1)[0]
        if (!target) return
        sections.value.splice(newIndex, 0, target)
        persistOrder()
      },
    }) as SortableLike
  }

  onUnmounted(() => {
    destroySortable()
  })

  return {
    sections,
    visibleSections,
    sortOpen,
    createSortable,
    destroySortable,
  }
}
