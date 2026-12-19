import type { AxiosRequestConfig, AxiosResponse } from 'axios'
import instance from '~/http'

export interface RequestOptions {
  method: string
  url: string
  data?: RequestData
  params?: unknown
  config?: AxiosRequestConfig
  deleteDataInBody?: boolean
}

export interface RawRequestOptions extends RequestOptions {
  config: AxiosRequestConfig & { responseIntercept: false }
}

function axios<T = unknown>(options: RawRequestOptions): Promise<AxiosResponse<T>>
function axios<T = unknown>(options: RequestOptions): Promise<ApiResponse<T>>
function axios({
  method,
  url,
  data,
  params,
  config,
  deleteDataInBody,
}: RequestOptions): Promise<unknown> {
  method = method.toLowerCase()
  if (method === 'get') {
    return instance.get(url, { params: data, ...config })
  } else if (method === 'post') {
    return instance.post(url, data, { params, ...config })
  } else if (method === 'put') {
    return instance.put(url, data, { params, ...config })
  } else if (method === 'delete') {
    return deleteDataInBody
      ? instance.delete(url, { data, ...config })
      : instance.delete(url, { params: data, ...config })
  } else if (method === 'patch') {
    return instance.patch(url, data, { params, ...config })
  } else {
    console.error('未知的 method:' + method)
    return Promise.reject('不支持的请求方法')
  }
}

export async function requestPage<T>(options: RequestOptions): Promise<PageResponse<T>> {
  const response = await axios<T[]>(options)
  const total = response?.dataCount
  if (
    !Array.isArray(response?.data) ||
    typeof total !== 'number' ||
    !Number.isSafeInteger(total) ||
    total < 0
  ) {
    throw new Error('分页响应格式不正确')
  }
  return { ...response, dataCount: total }
}

export default axios
