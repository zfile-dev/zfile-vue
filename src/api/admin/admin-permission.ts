import axios from '~/http/request'
import type { PermissionGroup } from '~/types/admin/permission-group'

export const getPermissionSimpleGroupedListReq = (): Promise<ApiResponse<PermissionGroup[]>> => {
  return axios({
    url: '/api/admin/permission/listSimpleGrouped',
    method: 'get',
  })
}
