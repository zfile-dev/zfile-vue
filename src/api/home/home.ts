import type { AxiosResponse } from 'axios'
import axios from '~/http/request'
export { loadGlobalSiteConfigReq } from './site-config'
import type {
  BatchGenerateLinkResult,
  FileInfoResult,
  FileItemResult,
  StorageSourceItem,
} from '~/types/home'

type StorageKey = string | number
export const loadStorageConfigReq = (
  data?: RequestData,
  signal?: AbortSignal
): Promise<ApiResponse<FolderConfig>> => {
  return axios({
    url: '/api/site/config/storage',
    method: 'post',
    data,
    config: { signal, showDefaultMsg: false },
  })
}

export const loadUserRootPathReq = (
  storageKey: StorageKey,
  signal?: AbortSignal
): Promise<ApiResponse<string>> => {
  return axios({
    url: `/api/site/config/userRootPath/${storageKey}`,
    method: 'get',
    config: {
      signal,
      showDefaultMsg: false,
    },
  })
}

export const getSourceListReq = (data?: RequestData): Promise<ApiResponse<StorageSourceItem[]>> => {
  return axios({
    url: '/api/storage/list',
    method: 'get',
    data,
  })
}

export const loadFileListReq = (
  data?: RequestData,
  signal?: AbortSignal
): Promise<ApiResponse<FileInfoResult>> => {
  return axios({
    url: '/api/storage/files',
    method: 'post',
    data,
    config: {
      signal,
      showDefaultMsg: false,
    },
  })
}

export const loadFileItemReq = (
  data?: RequestData
): Promise<AxiosResponse<ApiResponse<FileItemResult>>> => {
  return axios({
    url: '/api/storage/file/item',
    method: 'post',
    data,
    config: {
      responseIntercept: false,
      showDefaultMsg: false,
    },
  })
}

export const batchGeneratePathLinkReq = (
  data?: RequestData
): Promise<ApiResponse<BatchGenerateLinkResult[]>> => {
  return axios({
    url: '/api/path-link/batch/generate',
    method: 'post',
    data,
  })
}

export const batchGenerateShortLinkReq = (
  data?: RequestData
): Promise<ApiResponse<BatchGenerateLinkResult[]>> => {
  return axios({
    url: '/api/short-link/batch/generate',
    method: 'post',
    data,
  })
}

export const validateShortLinkCustomKeyReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/short-link/custom-key/validate',
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}
