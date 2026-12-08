import axios from '~/http/request'
import type { PermissionTemplateItem } from '~/types/admin/permission-template'

type TemplateId = string | number

export const listPermissionTemplateReq = (): Promise<ApiResponse<PermissionTemplateItem[]>> => {
  return axios({
    url: '/api/admin/permission-template/list',
    method: 'get',
  })
}

export const savePermissionTemplateReq = (data: RequestData): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/admin/permission-template/save',
    method: 'post',
    data,
  })
}

export const deletePermissionTemplateReq = (id: TemplateId): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/permission-template/${id}`,
    method: 'delete',
  })
}
