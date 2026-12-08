import axios from '~/http/request'

export const loadGDDrivesReq = (
  data?: RequestData
): Promise<ApiResponse<Array<Record<string, unknown>>>> => {
  return axios({
    url: '/api/admin/tools/gd/drives',
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}
