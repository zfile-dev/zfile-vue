import axios from '~/http/request'
import { requestWithEncryptedPasswords } from '~/utils/password-transfer-crypto'

export const installStatusReq = (): Promise<ApiResponse<boolean>> => {
  return axios({
    url: '/api/install/status',
    method: 'get',
  })
}

export const installReq = async (data?: RequestData): Promise<ApiResponse<void>> => {
  return requestWithEncryptedPasswords(
    {
      url: '/api/install',
      method: 'post',
      data,
    },
    ['password']
  ) as Promise<ApiResponse<void>>
}
