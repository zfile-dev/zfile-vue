import axios from '~/http/request'
import type {
  NetworkProxyItem,
  NetworkProxyTestConfig,
  ProxyCheckResult,
} from '~/types/admin/network-proxy'

type ProxyId = string | number

// 健康状态和延迟由单独的连通性检测提供。
export const loadProxyListReq = (config?: {
  showDefaultMsg?: boolean
}): Promise<ApiResponse<NetworkProxyItem[]>> => {
  return axios({
    url: '/api/admin/proxy/list',
    config,
    method: 'get',
  })
}

export const saveProxyReq = (data: RequestData): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/admin/proxy/save',
    method: 'post',
    data,
  })
}

export const deleteProxyReq = (id: ProxyId): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/proxy/${id}`,
    method: 'delete',
  })
}

// 传 proxyId 检测已保存的代理，传连接参数则检测未保存的配置。
export const checkProxyReq = (data: RequestData): Promise<ApiResponse<ProxyCheckResult>> => {
  return axios({
    url: '/api/admin/proxy/check',
    method: 'post',
    data,
  })
}

export const loadProxyTestConfigReq = (): Promise<ApiResponse<NetworkProxyTestConfig>> => {
  return axios({
    url: '/api/admin/proxy/test-config',
    config: { showDefaultMsg: false },
    method: 'get',
  })
}

// 保存代理连通性测试目标地址与超时时间，空值由后端恢复默认值
export const saveProxyTestConfigReq = (
  data: NetworkProxyTestConfig
): Promise<ApiResponse<NetworkProxyTestConfig>> => {
  return axios({
    url: '/api/admin/proxy/test-config',
    method: 'post',
    data,
  })
}
