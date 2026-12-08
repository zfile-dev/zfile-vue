import type { AxiosResponse } from 'axios'

import axios from '~/http/request'

export interface MountItem {
  path: string
  fsType: string
  readOnly: boolean
  volumeType: string
  /** mountinfo 的挂载源子路径，服务端可能返回空值。 */
  hostPath: string
}

export type VolumeType = 'BIND' | 'ANON_VOLUME' | 'NAMED_VOLUME'

export type MountStatus =
  | 'MOUNTED'
  | 'READ_ONLY'
  | 'UNMOUNTED'
  | 'ANON_VOLUME'
  | 'EXTERNAL_DB'
  | 'NOT_APPLICABLE'

export type PathSeverity = 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO'

export interface CriticalPathItem {
  key: string
  displayName: string
  /** 容器内路径，外部数据库等场景可能为空 */
  containerPath: string | null
  status: MountStatus
  severity: PathSeverity
  /** 未挂载或使用匿名卷时提供 -v 修复建议。 */
  suggestion: string | null
  /** 目录占用字节数，后端未采集或不适用时为空 */
  sizeBytes?: number
  sizeReadable?: string
}

export interface CriticalTag {
  key: 'db' | 'log' | 'config' | 'thumbnail'
  displayName: string
  containerPath: string | null
  status: MountStatus
  severity: PathSeverity
}

/** virtual 行用于呈现未对应真实挂载的关键路径，例如外部数据库。 */
export interface UnifiedMountRow {
  containerPath: string | null
  hostPath: string | null
  volumeType: string | null
  fsType: string | null
  /** 是否只读；虚拟行为 null 表示不适用 */
  readOnly: boolean | null
  suggestion: string | null
  virtual: boolean
  criticalTags: CriticalTag[]
}

export interface RuntimeEnv {
  inContainer: boolean
  runtime: string
  /** 当前数据库类型（产品名，如 SQLite / MySQL）；获取失败时为 null */
  dbType?: string | null
  bindMounts: MountItem[]
  criticalPaths: CriticalPathItem[]
  unifiedMountRows: UnifiedMountRow[]
}

export const getRuntimeEnvReq = (): Promise<ApiResponse<RuntimeEnv>> => {
  return axios({
    url: '/api/admin/system/runtime-env',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export const downloadConfigFileReq = (): Promise<AxiosResponse<Blob>> => {
  return axios({
    url: '/api/admin/system/config-file/download',
    method: 'get',
    config: {
      responseType: 'blob',
      showDefaultMsg: false,
      responseIntercept: false,
    },
  })
}

export interface DbVacuumResult {
  beforeBytes: number
  afterBytes: number
  reclaimedBytes: number
  reclaimedReadable: string
  durationMs: number
}

/** VACUUM 仅适用于 SQLite，执行期间会短暂锁库。 */
export const vacuumDbReq = (): Promise<ApiResponse<DbVacuumResult>> => {
  return axios({
    url: '/api/admin/system/db/vacuum',
    method: 'post',
  })
}
