import axios from '~/http/request'
import useFilePwd from '~/composables/file/useFilePwd'
import type { AxiosRequestConfig } from 'axios'
import type { UploadConflictCheckItem, UploadConflictCheckResult } from '~/services/upload/types'
import type {
  BatchOperatorResult,
  NewFileResult,
  UploadConflictDecision,
  UploadPrepareResult,
} from '~/types/file-operator'
let { getPathPwd } = useFilePwd()

interface FileOperatorPayload {
  path: string
  password?: string
  [key: string]: unknown
}

const fillPassword = (data: FileOperatorPayload, field = 'password') => {
  if (typeof data[field] !== 'string') {
    data[field] = getPathPwd(data.path)
  }
}

export const newFolderReq = (
  data: FileOperatorPayload,
  config?: AxiosRequestConfig
): Promise<ApiResponse<void>> => {
  fillPassword(data)
  return axios({
    url: `/api/file/operator/mkdir`,
    method: 'post',
    data,
    config,
  })
}
export const newFileReq = (
  data: FileOperatorPayload,
  config?: AxiosRequestConfig
): Promise<ApiResponse<NewFileResult>> => {
  fillPassword(data)
  return axios({
    url: `/api/file/operator/new/file`,
    method: 'post',
    data,
    config,
  })
}

export const batchDeleteReq = (data: RequestData): Promise<ApiResponse<BatchOperatorResult[]>> => {
  return axios({
    url: `/api/file/operator/delete/batch`,
    method: 'post',
    data,
  })
}

export const renameFileReq = (
  data: FileOperatorPayload,
  config?: AxiosRequestConfig
): Promise<ApiResponse<void>> => {
  fillPassword(data)
  return axios({
    url: `/api/file/operator/rename/file`,
    method: 'post',
    data,
    config,
  })
}

export const renameFolderReq = (
  data: FileOperatorPayload,
  config?: AxiosRequestConfig
): Promise<ApiResponse<void>> => {
  fillPassword(data, 'parentPathPassword')
  return axios({
    url: `/api/file/operator/rename/folder`,
    method: 'post',
    data,
    config,
  })
}

export const uploadFileReq = (
  data: FileOperatorPayload,
  config?: AxiosRequestConfig
): Promise<ApiResponse<string>> => {
  fillPassword(data)
  return axios({
    url: `/api/file/operator/upload/file`,
    method: 'post',
    data,
    config,
  })
}

export const uploadEmptyFileReq = (
  data: FileOperatorPayload,
  config?: AxiosRequestConfig
): Promise<ApiResponse<UploadConflictDecision>> => {
  fillPassword(data)
  return axios({
    url: `/api/file/operator/upload/empty/file`,
    method: 'post',
    data,
    config,
  })
}

export const completeTusUploadReq = (
  uploadUrl: string,
  config?: AxiosRequestConfig
): Promise<ApiResponse<void>> => {
  return axios({
    url: `${uploadUrl}/completion`,
    method: 'post',
    config: { containToken: true, ...config },
  })
}

export const prepareUploadFileReq = (
  data: FileOperatorPayload,
  config?: AxiosRequestConfig
): Promise<ApiResponse<UploadPrepareResult>> => {
  fillPassword(data)
  return axios({
    url: `/api/file/operator/upload/file/prepare`,
    method: 'post',
    data,
    config,
  })
}

export const checkUploadConflictsReq = (
  data: {
    storageKey: string
    items: UploadConflictCheckItem[]
    password?: string
    pathPasswordMap?: Record<string, string>
  },
  config?: AxiosRequestConfig
): Promise<ApiResponse<UploadConflictCheckResult[]>> => {
  return axios({
    url: `/api/file/operator/upload/conflicts/check`,
    method: 'post',
    data,
    config,
  })
}

export const moveFileReq = (data: RequestData): Promise<ApiResponse<BatchOperatorResult[]>> => {
  return axios({
    url: `/api/file/operator/move/file`,
    method: 'post',
    data,
  })
}

export const moveFolderReq = (data: RequestData): Promise<ApiResponse<BatchOperatorResult[]>> => {
  return axios({
    url: `/api/file/operator/move/folder`,
    method: 'post',
    data,
  })
}

export const copyFileReq = (data: RequestData): Promise<ApiResponse<BatchOperatorResult[]>> => {
  return axios({
    url: `/api/file/operator/copy/file`,
    method: 'post',
    data,
  })
}

export const copyFolderReq = (data: RequestData): Promise<ApiResponse<BatchOperatorResult[]>> => {
  return axios({
    url: `/api/file/operator/copy/folder`,
    method: 'post',
    data,
  })
}
