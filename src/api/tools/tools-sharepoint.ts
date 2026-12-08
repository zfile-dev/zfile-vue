import axios from '~/http/request'

export const loadSharePointSitesReq = (
  data?: RequestData
): Promise<ApiResponse<Array<Record<string, unknown>>>> => {
  return axios({
    url: '/api/admin/tools/sharepoint/getSites',
    method: 'post',
    data,
  })
}

export const loadSharePointSiteListsReq = (
  data?: RequestData
): Promise<ApiResponse<Array<Record<string, unknown>>>> => {
  return axios({
    url: '/api/admin/tools/sharepoint/getSiteLists',
    method: 'post',
    data,
  })
}
