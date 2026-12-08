import axiosOrigin from 'axios'
import type { ResponseType } from 'axios'

export const getFileTextReq = (url: string, responseType?: ResponseType, signal?: AbortSignal) => {
  return axiosOrigin.get(url, {
    withCredentials: false,
    signal,
    responseType: responseType || 'blob',
  })
}
