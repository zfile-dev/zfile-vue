import {
  getDashboardOverviewReq,
  getKpiDetailReq,
  getSecurityOverviewReq,
} from '~/api/admin/dashboard'

function useDashboardReading<T>(
  label: string,
  section: string,
  request: () => Promise<ApiResponse<T>>
) {
  const data = shallowRef<T | null>(null)
  const pending = ref(false)
  const status = reactive({ label, section, failed: false, updatedAt: '' })

  const refresh = async () => {
    pending.value = true
    try {
      const response = await request()
      if (response.data == null) throw new Error('响应缺少统计数据')
      data.value = response.data
      status.failed = false
      status.updatedAt = new Date().toLocaleTimeString('zh-CN', { hour12: false })
    } catch (error) {
      status.failed = true
      console.error(`[dashboard] ${label}读取失败`, error)
    } finally {
      pending.value = false
    }
  }
  return { data, pending, status, refresh }
}

export default function useDashboardData() {
  const overview = useDashboardReading('资源概览', 'kpi', getDashboardOverviewReq)
  const detail = useDashboardReading('资源明细', 'kpi', getKpiDetailReq)
  const security = useDashboardReading('安全概览', 'security', getSecurityOverviewReq)
  const readings = [overview, detail, security]
  const failures = computed(() =>
    readings.filter((item) => item.status.failed).map((item) => item.status)
  )
  const updatedAt = ref('')
  const refresh = async () => {
    await Promise.all(readings.map((item) => item.refresh()))
    if (!failures.value.length)
      updatedAt.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  }

  return {
    overview: overview.data,
    loading: overview.pending,
    kpiDetail: detail.data,
    securityOverview: security.data,
    securityLoading: security.pending,
    failures,
    allFailed: computed(() => failures.value.length === readings.length),
    updatedAt,
    refresh,
  }
}
