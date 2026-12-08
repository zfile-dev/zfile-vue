import axios from '~/http/request'
import type { Open115QrCodeResult, Open115QrCodeStatus } from '~/types/tools'

export const authDeviceCodeReq = (
  data?: RequestData
): Promise<ApiResponse<Open115QrCodeResult>> => {
  return axios({
    url: '/api/admin/tools/115/qrcode',
    method: 'get',
    data,
  })
}

export const getStatusReq = (data?: RequestData): Promise<ApiResponse<Open115QrCodeStatus>> => {
  return axios({
    url: '/api/admin/tools/115/qrCodeStatus',
    method: 'post',
    data,
  })
}
