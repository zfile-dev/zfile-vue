import type { AxiosResponse } from 'axios'
import axios from '~/http/request'
import { readAdminConfig, saveAdminConfig } from './config-state'
import type {
  AccessConfigVO,
  ClientIpPresetsVO,
  GuestConfigVO,
  LinkConfigVO,
  LinkLimitInfo,
  OnlyOfficeConfigTestResult,
  SecurityConfigVO,
  SessionConfigVO,
  ShareConfigUpdate,
  ShareConfigVO,
  SiteConfigVO,
  SiteConfigUpdate,
  TestRuleMatcherRequest,
  SecurityConfigUpdate,
  GuestConfigUpdate,
  AccessConfigUpdate,
  LinkConfigUpdate,
  TusStorageStatusVO,
  UploadConfigVO,
  UploadConfigUpdate,
  ViewConfigVO,
} from '~/types/admin-setting'

export const loadSiteConfigReq = (): Promise<ApiResponse<SiteConfigVO>> => {
  return readAdminConfig('admin-config-site', () =>
    axios({
      url: '/api/admin/config/site',
      method: 'get',
    })
  )
}

export const updateSiteSettingReq = (
  data: SiteConfigUpdate,
  reload: () => Promise<unknown> = loadSiteConfigReq
): Promise<ApiResponse<void>> => {
  return saveAdminConfig(
    axios({
      url: '/api/admin/config/site',
      method: 'put',
      data,
    }),
    [reload]
  )
}

export const updateFavoriteSettingReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return saveAdminConfig(
    axios({
      url: '/api/admin/config/favorite-setting',
      method: 'put',
      data,
    }),
    [loadSiteConfigReq, loadViewConfigReq]
  )
}

export const getServerAddressReq = (): Promise<ApiResponse<string>> => {
  return axios({
    url: '/api/admin/serverAddress',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export const getServerHeadersReq = (): Promise<ApiResponse<string>> => {
  return axios({
    url: '/api/admin/headers',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export type DnsMode = 'system' | 'custom'

export type DnsCheckStatus = 'success' | 'warn' | 'fail' | 'unknown'

export interface DnsResolveResult {
  success: boolean | null
  ips: string[] | null
  costMs: number | null
  error: string | null
}

export interface DnsCheckResult {
  domain: string | null
  /** 检测时使用的 DNS 模式，双路测试时为空 */
  dnsMode: DnsMode | null
  customDnsServer: string | null
  systemResolve: DnsResolveResult | null
  customResolve: DnsResolveResult | null
  status: DnsCheckStatus | null
  message: string | null
  checkTime: number | null
}

export interface DnsStatusResult {
  dnsMode: DnsMode
  customDnsServer: string
  /** 从未检测时，最近一次检测的时间、状态和详情均为 null。 */
  lastCheckTime: number | null
  lastCheckStatus: DnsCheckStatus | null
  lastCheckMessage: string
  lastCheckDetails: DnsCheckResult | null
  loginNotifyDisabled: boolean
}

export const getSystemDnsServersReq = (): Promise<ApiResponse<string[]>> => {
  return axios({
    url: '/api/admin/config/dns/system-servers',
    method: 'get',
  })
}

export const loadDnsStatusReq = (): Promise<ApiResponse<DnsStatusResult>> => {
  return axios({
    url: '/api/admin/config/dns',
    method: 'get',
  })
}

export const testDnsReq = (data?: RequestData): Promise<ApiResponse<DnsCheckResult>> => {
  return axios({
    url: '/api/admin/config/dns/test',
    method: 'post',
    data,
  })
}

export const updateDnsSettingReq = (data?: RequestData): Promise<ApiResponse<DnsStatusResult>> => {
  return axios({
    url: '/api/admin/config/dns',
    method: 'put',
    data,
  })
}

export const updateDnsNotifyReq = (disabled: boolean): Promise<ApiResponse<DnsStatusResult>> => {
  return axios({
    url: '/api/admin/config/dns/notify',
    method: 'put',
    data: { disabled },
  })
}

export const loadViewConfigReq = (): Promise<ApiResponse<ViewConfigVO>> => {
  return readAdminConfig('admin-config-view', () =>
    axios({
      url: '/api/admin/config/view',
      method: 'get',
    })
  )
}

export const updateViewSettingReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return saveAdminConfig(
    axios({
      url: '/api/admin/config/view',
      method: 'put',
      data,
    }),
    data && typeof data === 'object' && 'favoriteEnabled' in data
      ? [loadViewConfigReq, loadSiteConfigReq]
      : [loadViewConfigReq]
  )
}

export const patchViewSettingReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return saveAdminConfig(
    axios({
      url: '/api/admin/config/view',
      method: 'patch',
      data,
    }),
    [loadViewConfigReq]
  )
}

export const testOnlyOfficeConfigReq = (data: {
  onlyOfficeUrl?: string
  onlyOfficeSecret?: string
}): Promise<ApiResponse<OnlyOfficeConfigTestResult>> => {
  return axios({
    url: '/api/admin/onlyoffice/test',
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}

export const loadUploadConfigReq = (): Promise<ApiResponse<UploadConfigVO>> => {
  return readAdminConfig('admin-config-upload', () =>
    axios({
      url: '/api/admin/config/upload',
      method: 'get',
    })
  )
}

export const updateUploadSettingReq = (
  data: UploadConfigUpdate,
  reload: () => Promise<unknown> = loadUploadConfigReq
): Promise<ApiResponse<void>> => {
  return saveAdminConfig(
    axios({
      url: '/api/admin/config/upload',
      method: 'put',
      data,
    }),
    [reload]
  )
}

export const getTusStorageSizeReq = (): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/admin/config/upload/tusStorageSize',
    method: 'get',
  })
}

export const getTusStorageStatusReq = (): Promise<ApiResponse<TusStorageStatusVO>> => {
  return axios({
    url: '/api/admin/config/upload/tusStorageStatus',
    method: 'get',
  })
}

export const loadLinkConfigReq = (): Promise<ApiResponse<LinkConfigVO>> => {
  return readAdminConfig('admin-config-link', () =>
    axios({
      url: '/api/admin/config/link',
      method: 'get',
    })
  )
}

export const getClientIpReq = (): Promise<ApiResponse<string>> => {
  return axios({
    url: '/api/admin/clientIp',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export interface ClientIpHeaderInspection {
  headerName: string
  present: boolean
  clientIp: string | null
  selected: boolean
}

export interface ClientIpInspection {
  remoteAddress: string | null
  trustedProxy: boolean
  forwardedAddress: string | null
  matchedHeader: string | null
  clientIp: string | null
  headers: ClientIpHeaderInspection[]
}

export const inspectClientIpReq = (
  data?: RequestData
): Promise<ApiResponse<ClientIpInspection>> => {
  return axios({
    url: '/api/admin/clientIp/inspect',
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}

export const testRuleMatcherReq = (
  data: TestRuleMatcherRequest
): Promise<ApiResponse<string | null>> => {
  return axios({
    url: '/api/admin/rule-test',
    method: 'post',
    data,
  })
}

export const getLinkLimitInfoReq = (data?: RequestData): Promise<ApiResponse<LinkLimitInfo[]>> => {
  return axios({
    url: '/api/admin/link/limit/info',
    method: 'get',
    data,
  })
}

export const updateLinkSettingReq = (
  data: LinkConfigUpdate,
  reload: () => Promise<unknown> = loadLinkConfigReq
): Promise<ApiResponse<void>> => {
  return saveAdminConfig(
    axios({
      url: '/api/admin/config/link',
      method: 'put',
      data,
    }),
    [reload]
  )
}

export const loadSecurityConfigReq = (): Promise<ApiResponse<SecurityConfigVO>> => {
  return readAdminConfig('admin-config-security', () =>
    axios({
      url: '/api/admin/config/security',
      method: 'get',
    })
  )
}

export const updateSecuritySettingReq = (
  data: SecurityConfigUpdate,
  reload: () => Promise<unknown> = loadSecurityConfigReq
): Promise<ApiResponse<void>> => {
  return saveAdminConfig(
    axios({
      url: '/api/admin/config/security',
      method: 'put',
      data,
    }),
    [reload]
  )
}

export const updateSecurityPageReq = (
  data: {
    security: SecurityConfigUpdate
    session: SessionConfigVO
  },
  reload: () => Promise<void>
): Promise<ApiResponse<void>> =>
  saveAdminConfig(axios({ url: '/api/admin/config/security-page', method: 'put', data }), [reload])

export const updateAccessPageReq = (
  data: {
    guest: GuestConfigUpdate
    access: AccessConfigUpdate
  },
  reload: () => Promise<void>
): Promise<ApiResponse<void>> =>
  saveAdminConfig(axios({ url: '/api/admin/config/access-page', method: 'put', data }), [reload])

export const loadGuestConfigReq = (): Promise<ApiResponse<GuestConfigVO>> => {
  return readAdminConfig('admin-config-guest', () =>
    axios({
      url: '/api/admin/config/guest',
      method: 'get',
    })
  )
}

export const loadSessionConfigReq = (): Promise<ApiResponse<SessionConfigVO>> => {
  return readAdminConfig('admin-config-session', () =>
    axios({
      url: '/api/admin/config/session',
      method: 'get',
    })
  )
}

export const loadShareConfigReq = (): Promise<ApiResponse<ShareConfigVO>> => {
  return readAdminConfig('admin-config-share', () =>
    axios({
      url: '/api/admin/config/share',
      method: 'get',
    })
  )
}

export const updateShareConfigReq = (data: ShareConfigUpdate): Promise<ApiResponse<void>> => {
  return saveAdminConfig(
    axios({
      url: '/api/admin/config/share',
      method: 'put',
      data,
    }),
    [loadShareConfigReq]
  )
}

export const loadAccessConfigReq = (): Promise<ApiResponse<AccessConfigVO & ClientIpPresetsVO>> => {
  return readAdminConfig('admin-config-access', () =>
    axios({
      url: '/api/admin/config/access',
      method: 'get',
    })
  )
}

export const downloadLogReq = (): Promise<AxiosResponse<Blob>> => {
  return axios({
    url: '/api/admin/log/download',
    method: 'get',
    config: {
      responseType: 'blob',
      showDefaultMsg: false,
      responseIntercept: false,
    },
  })
}
