import { isAxiosError } from 'axios'
import { getSourceListReq, loadFileItemReq } from './home'
import { checkLoginReq } from './user'
import type { FavoriteAddParams, FavoriteListParams, FavoriteRecord } from './favorite'
import useStorageConfigStore from '~/stores/storage-config'
import { demoKey } from '~/utils/demo-site'

type Bookmark = FavoriteAddParams & { id: number; createTime: string }

const revision = ref(0)
window.addEventListener('storage', (event) => {
  if (!event.key || event.key.startsWith(demoKey('favorite:'))) revision.value++
})

const prefix = (username: string) => demoKey(`favorite:${encodeURIComponent(username)}:`)
const itemKey = (storageKey: string, path: string) => JSON.stringify([storageKey, path])

async function owner() {
  const cached = useStorageConfigStore().loginInfo
  const info = cached.username && cached.isLogin ? cached : (await checkLoginReq()).data
  if (!info.isLogin || !info.username) throw new Error('请登录后使用收藏')
  return info.username
}

function readBookmarks(username: string): Bookmark[] {
  const start = prefix(username)
  const rows: Bookmark[] = []
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(start)) continue
    const raw = localStorage.getItem(key)
    if (raw) rows.push(JSON.parse(raw) as Bookmark)
  }
  return rows
}

const fileIds = computed(() => {
  const username = useStorageConfigStore().loginInfo.username
  void revision.value
  const rows = username ? readBookmarks(username) : []
  return new Map(rows.map((row) => [itemKey(row.storageKey, row.fullPath), row.id]))
})

export const demoFavoriteId = (storageKey: string, path: string) =>
  fileIds.value.get(itemKey(storageKey, path))

export async function addDemoFavorite(params: FavoriteAddParams) {
  const key = prefix(await owner()) + itemKey(params.storageKey, params.fullPath)
  const existing = localStorage.getItem(key)
  if (existing) return (JSON.parse(existing) as Bookmark).id
  const random = crypto.getRandomValues(new Uint32Array(2))
  const id = 1 + random[0] * 0x100000 + (random[1] >>> 12)
  localStorage.setItem(key, JSON.stringify({ ...params, id, createTime: new Date().toISOString() }))
  revision.value++
  return id
}

function remove(username: string, row: Bookmark) {
  const key = prefix(username) + itemKey(row.storageKey, row.fullPath)
  const current = localStorage.getItem(key)
  if (!current || (JSON.parse(current) as Bookmark).id !== row.id) return false
  localStorage.removeItem(key)
  revision.value++
  return true
}

export async function removeDemoFavorite(id: number) {
  const username = await owner()
  const row = readBookmarks(username).find((entry) => entry.id === id)
  if (row) remove(username, row)
}

export async function demoFavoriteStorages() {
  const rows = readBookmarks(await owner())
  const sources = (await getSourceListReq()).data
  return sources
    .map(({ key, name }) => ({
      key,
      name,
      count: rows.filter((r) => r.storageKey === key).length,
    }))
    .filter((source) => source.count)
}

async function status(row: Bookmark): Promise<'valid' | 'missing' | 'unknown'> {
  try {
    const response = await loadFileItemReq({ storageKey: row.storageKey, path: row.fullPath })
    if (response.data.code !== '0') return 'unknown'
    return response.data.data?.type === row.fileType ? 'valid' : 'missing'
  } catch (error) {
    const code = isAxiosError(error) ? error.response?.data?.code : undefined
    return code === '41004' || code === '41026' ? 'missing' : 'unknown'
  }
}

export async function listDemoFavorites(params: FavoriteListParams) {
  const rows = readBookmarks(await owner())
  const sources = new Map((await getSourceListReq()).data.map((s) => [s.key, s.name]))
  const keyword = params.keyword?.trim().toLowerCase()
  const filtered = rows.filter(
    (row) =>
      (!params.storageKey || params.storageKey === row.storageKey) &&
      (!params.fileType || params.fileType === row.fileType) &&
      (!keyword ||
        row.fileName.toLowerCase().includes(keyword) ||
        row.fullPath.toLowerCase().includes(keyword))
  )
  const field = (row: Bookmark) =>
    params.orderBy === 'file_name'
      ? row.fileName
      : params.orderBy === 'storage_id'
        ? sources.get(row.storageKey) || ''
        : row.createTime
  filtered.sort(
    (a, b) =>
      field(a).localeCompare(field(b)) * (params.orderDirection === 'asc' ? 1 : -1) || b.id - a.id
  )
  const start = (params.page - 1) * params.limit
  const data = await Promise.all(
    filtered.slice(start, start + params.limit).map(async (row): Promise<FavoriteRecord> => {
      const storageName = sources.get(row.storageKey)
      return { ...row, storageName, valid: !!storageName && (await status(row)) === 'valid' }
    })
  )
  return { code: '0', msg: '', data, dataCount: filtered.length }
}

export async function clearInvalidDemoFavorites() {
  const username = await owner()
  const rows = readBookmarks(username)
  const sources = new Set((await getSourceListReq()).data.map((source) => source.key))
  let count = 0
  for (const row of rows) {
    if (
      (!sources.has(row.storageKey) || (await status(row)) === 'missing') &&
      remove(username, row)
    ) {
      count++
    }
  }
  return count
}
