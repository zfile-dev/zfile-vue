import axios from '~/http/request'
import type { StorageFilterRule } from '~/composables/admin/storage/storage-filter'
import type { StoragePasswordRule } from '~/composables/admin/storage/storage-password'
import type { StorageReadmeRule } from '~/composables/admin/storage/storage-readme'
import type { FolderRulePreviewResult } from '~/types/admin/folder-rule-preview'
import type { StorageFilterPreviewResult } from '~/types/admin/storage-filter'
import type {
  FilenameEncodingDetectResult,
  SaveStorageSourceResult,
  StorageContentBrowseResult,
  StoragePathItem,
  StorageSourceAdminItem,
  StorageSourceDetail,
  StorageSourceParamDef,
  StorageTypeInfo,
  StorageUserPermissionResult,
  TestStorageConnectionResult,
  WebdavCopyCapabilityResult,
} from '~/types/admin/storage'

type StorageId = string | number
type StorageAction = string

export const loadSupportStorageReq = (): Promise<ApiResponse<StorageTypeInfo[]>> => {
  return axios({
    url: '/api/admin/support-storage',
    method: 'get',
  })
}

export const loadStorageListReq = (
  data?: RequestData
): Promise<ApiResponse<StorageSourceAdminItem[]>> => {
  return axios({
    url: '/api/admin/storages',
    method: 'get',
    data,
  })
}

export const loadStorageItemReq = (
  storageKey: string
): Promise<ApiResponse<StorageSourceDetail>> => {
  return axios({
    url: `/api/admin/storage/${storageKey}`,
    method: 'get',
  })
}

export const deleteStorageReq = (id: StorageId): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/storage/${id}`,
    method: 'delete',
  })
}

export const switchEnableReq = (
  id: StorageId,
  action: StorageAction
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/storage/${id}/${action}`,
    method: 'post',
  })
}

export const storageSortReq = (data: RequestData): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/storage/sort`,
    method: 'post',
    data,
  })
}

export const storageParamsReq = (
  data: RequestData
): Promise<ApiResponse<StorageSourceParamDef[]>> => {
  return axios({
    url: `/api/admin/storage-params`,
    method: 'get',
    data,
  })
}

export const saveStorageSettingReq = (
  data: RequestData
): Promise<ApiResponse<SaveStorageSourceResult>> => {
  return axios({
    url: `/api/admin/storage`,
    method: 'post',
    data,
  })
}

export const existStorageKeyReq = (data: RequestData): Promise<ApiResponse<boolean>> => {
  return axios({
    url: `/api/admin/storage/exist/key`,
    method: 'get',
    data,
  })
}

export const loadStorageFilterReq = (
  storageKey: string
): Promise<ApiResponse<StorageFilterRule[]>> => {
  return axios({
    url: `/api/admin/storage/${storageKey}/filters`,
    method: 'get',
  })
}

export const saveStorageFilterReq = (
  storageKey: string,
  data: RequestData
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/storage/${storageKey}/filters`,
    method: 'post',
    data,
  })
}

export const previewStorageFilterReq = (
  storageId: StorageId,
  data: RequestData
): Promise<ApiResponse<StorageFilterPreviewResult>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/filters/preview`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const previewStoragePasswordReq = (
  storageId: StorageId,
  data: RequestData
): Promise<ApiResponse<FolderRulePreviewResult>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/password/preview`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const previewStorageReadmeReq = (
  storageId: StorageId,
  data: RequestData
): Promise<ApiResponse<FolderRulePreviewResult>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/readme/preview`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const loadStoragePasswordReq = (
  storageKey: string
): Promise<ApiResponse<StoragePasswordRule[]>> => {
  return axios({
    url: `/api/admin/storage/${storageKey}/password`,
    method: 'get',
  })
}

export const saveStoragePasswordReq = (
  storageKey: string,
  data: RequestData
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/storage/${storageKey}/password`,
    method: 'post',
    data,
  })
}

export const loadStorageReadmeReq = (
  storageKey: string
): Promise<ApiResponse<StorageReadmeRule[]>> => {
  return axios({
    url: `/api/admin/storage/${storageKey}/readme`,
    method: 'get',
  })
}

export const saveStorageReadmeReq = (
  storageKey: string,
  data: RequestData
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/storage/${storageKey}/readme`,
    method: 'post',
    data,
  })
}

export const loadStorageUserPermissionReq = (
  storageId: StorageId
): Promise<ApiResponse<StorageUserPermissionResult>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/user-permission`,
    method: 'get',
  })
}

export const saveStorageUserPermissionReq = (
  storageId: StorageId,
  data: RequestData
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/user-permission`,
    method: 'post',
    data,
  })
}

export const browseStorageUserPermissionPathReq = (
  storageId: StorageId,
  path: string
): Promise<ApiResponse<StoragePathItem[]>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/user-permission/browse-path`,
    method: 'post',
    data: { path },
    config: { showDefaultMsg: false },
  })
}

export const browseStorageContentReq = (
  storageId: StorageId,
  data: RequestData
): Promise<ApiResponse<StorageContentBrowseResult>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/content/browse`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const changeCompatibilityReadmeEnableReq = (
  id: StorageId,
  action: StorageAction
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/storage/${id}/compatibility_readme/${action}`,
    method: 'post',
  })
}

export const copyStorageReq = (data: RequestData): Promise<ApiResponse<number>> => {
  return axios({
    url: `/api/admin/storage/copy`,
    method: 'post',
    data,
  })
}

export const testStorageConnectionReq = (
  data: RequestData
): Promise<ApiResponse<TestStorageConnectionResult>> => {
  return axios({
    url: `/api/admin/storage/test-connection`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const testStorageConnectionByIdReq = (
  storageId: StorageId,
  data: RequestData
): Promise<ApiResponse<TestStorageConnectionResult>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/test-connection`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const probeWebdavCopyCapabilityReq = (
  data: RequestData
): Promise<ApiResponse<WebdavCopyCapabilityResult>> => {
  return axios({
    url: `/api/admin/storage/webdav/probe-copy-capability`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const probeWebdavCopyCapabilityByIdReq = (
  storageId: StorageId,
  data: RequestData
): Promise<ApiResponse<WebdavCopyCapabilityResult>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/webdav/probe-copy-capability`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const detectFilenameEncodingReq = (
  data: RequestData
): Promise<ApiResponse<FilenameEncodingDetectResult>> => {
  return axios({
    url: `/api/admin/storage/detect-filename-encoding`,
    method: 'post',
    data,
  })
}

export const browseStoragePathReq = (
  data: RequestData
): Promise<ApiResponse<StoragePathItem[]>> => {
  return axios({
    url: `/api/admin/storage/browse-path`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

// 路径浏览使用表单参数对应的物理根目录。
export const browseStoragePathByIdReq = (
  storageId: StorageId,
  data: RequestData
): Promise<ApiResponse<StoragePathItem[]>> => {
  return axios({
    url: `/api/admin/storage/${storageId}/browse-path`,
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}
