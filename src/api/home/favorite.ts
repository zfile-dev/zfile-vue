import { resolveDemoMode } from '~/api/home/site-config'
import {
  addDemoFavorite,
  removeDemoFavorite,
  listDemoFavorites,
  clearInvalidDemoFavorites,
  demoFavoriteStorages,
} from './demo-favorite'
import axios, { requestPage } from '~/http/request'
import type { PageParams } from '~/types/pagination'

export type FavoriteFileType = 'FILE' | 'FOLDER'

export interface FavoriteAddParams {
  storageKey: string
  fullPath: string
  fileName: string
  fileType: FavoriteFileType
}

export interface FavoriteRemoveParams {
  favoriteId: number
}

export interface FavoriteListParams extends PageParams {
  storageKey?: string
  keyword?: string
  fileType?: FavoriteFileType
  orderBy?: string
  orderDirection?: string
}

export interface FavoriteRecord {
  id: number
  storageKey?: string
  storageName?: string
  fullPath?: string
  fileName: string
  fileType: FavoriteFileType
  valid: boolean
  createTime: string
}

export interface FavoriteStorage {
  key: string
  name: string
  count: number
}

export const getFavoriteStorageListReq = async (): Promise<ApiResponse<FavoriteStorage[]>> => {
  if (await resolveDemoMode()) return { code: '0', msg: '', data: await demoFavoriteStorages() }
  return axios({
    url: '/api/favorite/storages',
    method: 'get',
  })
}

// 添加收藏（幂等），返回收藏记录 ID
export const addFavoriteReq = async (data: FavoriteAddParams): Promise<ApiResponse<number>> => {
  if (await resolveDemoMode()) return { code: '0', msg: '', data: await addDemoFavorite(data) }
  return axios({
    url: '/api/favorite/add',
    method: 'post',
    data,
  })
}

export const removeFavoriteReq = async (data: FavoriteRemoveParams): Promise<ApiResponse<void>> => {
  if (await resolveDemoMode())
    return { code: '0', msg: '', data: await removeDemoFavorite(data.favoriteId) }
  return axios({
    url: '/api/favorite/remove',
    method: 'delete',
    data,
  })
}

// valid 是当前页查询时校验的结果。
export const getFavoriteListReq = async (
  data: FavoriteListParams
): Promise<PageResponse<FavoriteRecord>> => {
  if (await resolveDemoMode()) return listDemoFavorites(data)
  return requestPage({
    url: '/api/favorite/list',
    method: 'get',
    data,
  })
}

export const clearInvalidFavoriteReq = async (): Promise<ApiResponse<number>> => {
  if (await resolveDemoMode())
    return { code: '0', msg: '', data: await clearInvalidDemoFavorites() }
  return axios({
    url: '/api/favorite/invalid',
    method: 'delete',
  })
}
