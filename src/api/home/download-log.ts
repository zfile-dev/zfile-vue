import axios from '~/http/request'

export const reportDownloadLogBatchReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/log/download/batch',
    method: 'post',
    data,
  })
}
