export interface NetworkProxyItem {
  id: number
  name: string
  type: string
  host: string
  port: number
  username?: string
  password?: string
  remark?: string
  createTime?: string
  updateTime?: string
  storageList: ReferencedStorageItem[]
}

export interface ReferencedStorageItem {
  id: number
  name: string
  key?: string
  type?: string
  typeDescription?: string
  enable?: boolean
}

export interface ProxyCheckResult {
  success: boolean
  costMs: number
  httpStatus?: number
  message?: string
  targetUrl?: string
}

export interface NetworkProxyTestConfig {
  targetUrl: string
  connectTimeoutSecond: number
  readTimeoutSecond: number
}

export interface NetworkProxyForm {
  id?: number
  name: string
  type: string
  host: string
  port: number | null
  username?: string
  password?: string
  remark?: string
}

export const PROXY_TYPE_OPTIONS = [
  { label: 'HTTP', value: 'HTTP' },
  { label: 'SOCKS', value: 'SOCKS' },
]

export const DEFAULT_PROXY_TEST_TARGET_URL = 'https://www.google.com/generate_204'
export const DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND = 5
export const DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND = 10
export const MAX_PROXY_TEST_TIMEOUT_SECOND = 15
