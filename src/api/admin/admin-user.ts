import axios from '~/http/request'
import type { AdminUserOption } from '~/types/admin/user-filter'
import { requestWithEncryptedPasswords } from '~/utils/password-transfer-crypto'
import type {
  AdminUserPasskeyItem,
  BatchUserPermissionRequest,
  UserSsoBinding,
  CheckUsernameDuplicateQuery,
  CopyUserPayload,
  UserDetail,
  UserListQuery,
} from '~/types/admin/user'

type UserId = string | number

export const getUserOptionsReq = (): Promise<ApiResponse<AdminUserOption[]>> =>
  axios({ url: '/api/admin/user/options', method: 'get' })

export const getUserListReq = (data?: UserListQuery): Promise<ApiResponse<UserDetail[]>> => {
  return axios({
    url: '/api/admin/user/list',
    method: 'get',
    data,
  })
}

export const batchLoginPolicyReq = (userIds: number[], loginPolicy: string) =>
  axios<void>({
    url: '/api/admin/user/login-policy/batch',
    method: 'post',
    data: { userIds, loginPolicy },
  })

export const batchUserPermissionsReq = (change: BatchUserPermissionRequest) =>
  axios<void>({
    url: '/api/admin/user/permissions/batch',
    method: 'post',
    data: { ...change },
    config: { showDefaultMsg: false },
  })

export const updateUserEnableReq = (id: UserId, enable: boolean): Promise<ApiResponse<number>> => {
  return axios({
    url: `/api/admin/user/${enable ? 'enable' : 'disable'}/${id}`,
    method: 'post',
  })
}

export const saveOrUpdateUserReq = async (
  data: RequestData,
  editId?: UserId
): Promise<ApiResponse<UserDetail>> => {
  return requestWithEncryptedPasswords(
    {
      url: editId === undefined ? '/api/admin/user/saveOrUpdate' : `/api/admin/user/${editId}/edit`,
      method: 'post',
      data,
    },
    ['password']
  ) as Promise<ApiResponse<UserDetail>>
}

export const deleteUserReq = (id: UserId): Promise<ApiResponse<number>> => {
  return axios({
    url: `/api/admin/user/delete/${id}`,
    method: 'delete',
  })
}

export const getUserInfoReq = (id: UserId): Promise<ApiResponse<UserDetail>> => {
  return axios({
    url: `/api/admin/user/${id}`,
    method: 'get',
  })
}

export const checkUsernameDuplicateReq = (
  data: CheckUsernameDuplicateQuery
): Promise<ApiResponse<boolean>> => {
  return axios({
    url: '/api/admin/user/checkDuplicate',
    method: 'get',
    data,
  })
}

export const copyUserReq = async (data: CopyUserPayload): Promise<ApiResponse<number>> => {
  return requestWithEncryptedPasswords(
    {
      url: '/api/admin/user/copy',
      method: 'post',
      data,
    },
    ['toPassword']
  ) as Promise<ApiResponse<number>>
}

export const getUser2FAStatusReq = (
  userId: UserId
): Promise<ApiResponse<{ configured: boolean; enabled: boolean }>> => {
  return axios({
    url: `/api/admin/user/${userId}/2fa/status`,
    method: 'get',
  })
}

export const deleteUser2FAReq = (userId: UserId): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/user/${userId}/2fa`,
    method: 'delete',
  })
}

export const getUserPasskeyListReq = (
  userId: UserId
): Promise<ApiResponse<AdminUserPasskeyItem[]>> => {
  return axios({
    url: `/api/admin/user/${userId}/passkey/list`,
    method: 'get',
  })
}

export const deleteUserPasskeyReq = (
  userId: UserId,
  credentialId: string
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/user/${userId}/passkey/${encodeURIComponent(credentialId)}`,
    method: 'delete',
  })
}

export const getUserSsoBindingsReq = (userId: UserId): Promise<ApiResponse<UserSsoBinding[]>> => {
  return axios({
    url: `/api/admin/user/${userId}/sso/bindings`,
    method: 'get',
  })
}

export const deleteUserSsoBindingReq = (
  userId: UserId,
  bindingId: UserId
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/user/${userId}/sso/bindings/${bindingId}`,
    method: 'delete',
  })
}
