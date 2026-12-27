import type { AxiosResponse } from 'axios'
import axios from '~/http/request'
import type { LogContentResult, LogFileDescriptor, LogLevelsResult } from '~/types/admin/log'

export const getLogFilesReq = (): Promise<ApiResponse<LogFileDescriptor[]>> => {
  return axios({
    url: '/api/admin/log/files',
    method: 'get',
  })
}

export const getLogLevelsReq = (): Promise<ApiResponse<LogLevelsResult>> => {
  return axios({
    url: '/api/admin/log/levels',
    method: 'get',
  })
}

export const setLogLevelReq = (
  loggerName: string,
  level: string,
  durationMinutes?: number
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/log/level/${encodeURIComponent(loggerName)}`,
    method: 'post',
    data: { level, durationMinutes },
  })
}

export const downloadLogFileReq = (fileKey: string): Promise<AxiosResponse<Blob>> => {
  return axios({
    url: '/api/admin/log/file/download',
    method: 'get',
    data: { fileKey },
    config: {
      responseType: 'blob',
      showDefaultMsg: false,
      responseIntercept: false,
    },
  })
}

export const getLogTailReq = (
  fileKey: string,
  lines = 200
): Promise<ApiResponse<LogContentResult>> => {
  return axios({
    url: '/api/admin/log/content/tail',
    method: 'get',
    data: { fileKey, lines },
  })
}

export const getLogContentReq = (
  fileKey: string,
  offset = 0,
  limit = 200
): Promise<ApiResponse<LogContentResult>> => {
  return axios({
    url: '/api/admin/log/content',
    method: 'get',
    data: { fileKey, offset, limit },
  })
}
