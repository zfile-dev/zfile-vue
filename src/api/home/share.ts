import axios, { requestPage } from '~/http/request'
import useGlobalConfigStore from '~/stores/global-config'
import type { AxiosResponse } from 'axios'
import type {
  CreateShareLinkResult,
  ShareFileInfoResult,
  ShareLinkInfo,
  SharePermission,
} from '~/types/share'

const globalConfigStore = useGlobalConfigStore()

interface ShareEntry {
  name: string
  type: 'FILE' | 'FOLDER'
}

interface CreateShareLinkParams {
  storageKey: string
  sharePath: string
  shareEntries: ShareEntry[]
  shareType: string
  expireDate?: string | null
  shareKey?: string | null
  password?: string | null
  ignoreFolderPassword?: boolean
  permission?: SharePermission
}

interface VerifySharePasswordParams {
  shareKey: string
  password: string
}

interface ShareFileListParams {
  shareKey: string
  path?: string
  password?: string
  folderPassword?: string
  orderBy?: string
  orderDirection?: string
}

export const createShareLinkReq = (
  params: CreateShareLinkParams
): Promise<ApiResponse<CreateShareLinkResult>> => {
  return axios({
    url: '/api/share/create',
    method: 'POST',
    data: params,
  })
}

export const getShareInfoReq = (shareKey: string): Promise<ApiResponse<ShareLinkInfo>> => {
  // 关闭默认错误弹窗，由页面自行处理无效分享文案
  return axios({
    url: `/api/share/info/${shareKey}`,
    method: 'GET',
    config: { showDefaultMsg: false },
  })
}

export const verifySharePasswordReq = (
  params: VerifySharePasswordParams
): Promise<ApiResponse<boolean>> => {
  return axios({
    url: '/api/share/verify',
    method: 'POST',
    data: params,
  })
}

export const getVerifiedShareInfoReq = (
  params: VerifySharePasswordParams
): Promise<ApiResponse<ShareLinkInfo | null>> => {
  return axios({
    url: '/api/share/verify',
    method: 'POST',
    params: { includeInfo: true },
    data: params,
  })
}

export const getShareFileListReq = (
  params: ShareFileListParams
): Promise<ApiResponse<ShareFileInfoResult>> => {
  return axios({
    url: '/api/share/files',
    method: 'POST',
    data: params,
    config: {
      showDefaultMsg: false,
    },
  })
}

export const getShareFilePreviewUrlReq = (data: {
  shareKey: string
  path: string
  sharePassword: string
  folderPassword: string
}): Promise<ApiResponse<string>> =>
  axios({
    url: '/api/share/file/preview-url',
    method: 'POST',
    data,
    config: { showDefaultMsg: false },
  })

export const resolveShareFileDownloadUrl = (url?: string) => {
  if (!url) {
    return ''
  }
  return new URL(url, globalConfigStore.serverAddress).toString()
}

export const getUserShareListReq = (
  params: RequestData = {}
): Promise<PageResponse<ShareLinkInfo>> => {
  return requestPage({
    url: '/api/share/list',
    method: 'GET',
    data: params,
  })
}

export const deleteShareReq = (shareKey: string): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/share/by-key/${encodeURIComponent(shareKey)}`,
    method: 'DELETE',
  })
}

export const deleteExpiredSharesReq = (): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/share/cleanup/expired',
    method: 'DELETE',
  })
}

export const deleteAllMySharesReq = (): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/share/cleanup/all',
    method: 'DELETE',
  })
}

export const exportUserShareListReq = (data: RequestData = {}): Promise<AxiosResponse<Blob>> => {
  return axios({
    url: '/api/share/export',
    method: 'get',
    data,
    config: {
      responseType: 'blob',
      showDefaultMsg: false,
      responseIntercept: false,
    },
  })
}
