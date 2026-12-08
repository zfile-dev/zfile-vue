import axios from '~/http/request'

interface DeviceCodeData {
  appKey: string
  // 编辑时探测使用表单所选代理，省略 proxyId 表示直连。
  proxyId?: number
}

interface DeviceCodeStatusData {
  appKey: string
  secretKey: string
  deviceCode: string
  proxyId?: number
}

export const getDeviceCodeReq = (
  data: DeviceCodeData
): Promise<ApiResponse<Record<string, unknown>>> => {
  return axios({
    url: '/api/admin/tools/baidu-netdisk/deviceCode',
    method: 'get',
    data,
  })
}

export const getDeviceCodeStatusReq = (
  data: DeviceCodeStatusData
): Promise<ApiResponse<Record<string, unknown>>> => {
  return axios({
    url: '/api/admin/tools/baidu-netdisk/deviceCodeStatus',
    method: 'post',
    data,
  })
}
