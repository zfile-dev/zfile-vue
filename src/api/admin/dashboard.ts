import axios from '~/http/request'

export interface DashboardOverview {
  storageCount: number
  userCount: number
  shareCount: number
  shortLinkCount: number
}

export const getDashboardOverviewReq = (): Promise<ApiResponse<DashboardOverview>> => {
  return axios({
    url: '/api/admin/dashboard/overview',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export interface DashboardTrendItem {
  /** 日期，"yyyy-MM-dd" */
  date: string
  count: number
}

/** `*Trend` 字段均为近 14 天的逐日计数。 */
export interface KpiDetail {
  storageEnabledCount: number
  storageDisabledCount: number
  userWeeklyNewCount: number
  userTrend: DashboardTrendItem[]
  shareValidCount: number
  shareTrend: DashboardTrendItem[]
  shortTodayNewCount: number
  shortTrend: DashboardTrendItem[]
}

export const getKpiDetailReq = (): Promise<ApiResponse<KpiDetail>> => {
  return axios({
    url: '/api/admin/dashboard/kpi-detail',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export interface RecentLoginItem {
  username: string | null
  ip: string | null
  userAgent: string | null
  /** 服务端时间格式为 yyyy-MM-dd HH:mm:ss。 */
  loginTime: string | null
  success: boolean
}

export interface SecurityOverview {
  todayLoginCount: number
  todayLoginFailCount: number
  /** 按登录时间倒序。 */
  recentLogins: RecentLoginItem[]
}

export const getSecurityOverviewReq = (): Promise<ApiResponse<SecurityOverview>> => {
  return axios({
    url: '/api/admin/dashboard/security-overview',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export const updateDashboardOrderReq = (order: string[]): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/config/dashboard-order',
    method: 'put',
    data: { dashboardSectionOrder: order },
  })
}
