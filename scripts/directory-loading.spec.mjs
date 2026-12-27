import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { constant } from '~/constant'
import useFileViewError from '~/composables/file/useFileViewError'
import { previewErrors } from '~/utils/preview-page'
import { createMountTree } from '~/utils/storage-mounts'
import { deferred } from './deferred.mjs'

const key = ref('local')
const path = ref('/')
const loading = ref(false)
const storageListLoaded = ref(false)
const mountTree = ref(createMountTree([]))
const list = vi.fn()
const config = vi.fn()
const putPathPwd = vi.fn()
const prompt = vi.fn()
const { errorState } = useFileViewError()
const files = {
  updateFileList: vi.fn(),
  updateCacheInfo: vi.fn(),
  updateOldStorageKey: vi.fn(),
}
const settings = {
  folderConfig: {},
  globalConfig: {},
  invalidateFolderConfig: vi.fn(),
  updateFolderConfig: vi.fn(),
  updateUserRootPath: vi.fn(),
}

vi.mock('~/api/home/home', () => ({ loadFileListReq: list, loadStorageConfigReq: config }))
vi.mock('~/stores/file-data', () => ({ default: () => files }))
vi.mock('~/stores/storage-config', () => ({ default: () => settings }))
vi.mock('~/stores/global-config', () => ({
  default: () => ({ zfileConfig: { skeleton: { size: 0 } } }),
}))
vi.mock('~/composables/useRouterData', () => ({
  default: () => ({ storageKey: key, currentPath: path, fullpath: ref([]) }),
}))
vi.mock('~/composables/header/useHeaderStorageList', () => ({
  default: () => ({
    storageListLoaded,
    mountTree,
    findStorageByKey: (key) => mountTree.value.roots.has(key),
  }),
}))
vi.mock('~/composables/file/useFilePwd', () => ({
  default: () => ({ getPathPwd: () => '', putPathPwd, popPassword: prompt }),
}))
vi.mock('~/composables/file/useFileLoading', () => ({
  default: () => ({
    loading,
    firstLoading: ref(false),
    skeletonLoading: ref(false),
    markLoadingLocation: vi.fn(),
    markCommittedLocation: vi.fn(),
  }),
}))
vi.mock('~/composables/file/useFileSelect', () => ({ default: () => ({ selectRows: ref([]) }) }))
vi.mock('~/composables/file/useFileContextMenu', () => ({ default: () => ({}) }))
vi.mock('~/composables/file/useFileOperator', () => ({ default: () => ({}) }))
vi.mock('~/composables/file/useFilePreview', () => ({ default: () => ({}) }))
vi.mock('~/composables/file/useFileSearch', () => ({
  default: () => ({ showSearchResult: ref(false) }),
}))
vi.mock('~/composables/file/useGalleryViewMode', () => ({
  default: () => ({ applyGalleryPolicy: vi.fn() }),
}))
vi.mock('~/utils', () => ({ getPathBaseName: () => '' }))

vi.stubGlobal('useTitle', () => ref(''))
const { default: useFileData } = await import('~/composables/file/useFileData')
const { loadFile, cancelDirectoryLoad, configFailure, directoryConfigState } = useFileData()
const entry = (name) => ({ data: { files: [{ name, type: 'FILE' }] } })
const folder = (rootPath) => ({
  data: { rootPath, galleryMode: 'OFF', permission: {}, metadata: {} },
})
function requests() {
  const listing = deferred()
  const setting = deferred()
  list.mockReturnValueOnce(listing.promise)
  config.mockReturnValueOnce(setting.promise)
  return { listing, setting }
}
beforeEach(() => {
  vi.clearAllMocks()
  storageListLoaded.value = false
  mountTree.value = createMountTree([])
  vi.stubGlobal('constant', constant)
  path.value = '/'
  key.value = 'local'
  files.oldStorageKey = null
  loading.value = false
})
afterEach(cancelDirectoryLoad)

it('同时加载列表和设置，重复初始化合并，列表成功前不提交配置', async () => {
  const { listing, setting } = requests()
  loadFile({ init: true })
  loadFile({ init: true })
  expect(list).toHaveBeenCalledOnce()
  expect(config).toHaveBeenCalledOnce()
  setting.resolve(folder('/alice'))
  await flushPromises()
  expect(settings.updateFolderConfig).not.toHaveBeenCalled()
  listing.resolve(entry('first'))
  await flushPromises()
  expect(settings.updateUserRootPath).toHaveBeenCalledWith('/alice')
  expect(files.updateFileList).toHaveBeenCalledWith(entry('first').data.files)
  expect(loading.value).toBe(false)
})

it('同路径手动刷新取消旧请求，旧列表成功也不会回写配置或密码', async () => {
  const old = requests(),
    fresh = requests()
  loadFile({ init: true })
  loadFile()
  expect(list.mock.calls[0][1].aborted).toBe(true)
  expect(config.mock.calls[0][1].aborted).toBe(true)
  fresh.setting.resolve(folder('/new'))
  fresh.listing.resolve(entry('new'))
  await flushPromises()
  old.listing.resolve(entry('old'))
  old.setting.resolve(folder('/old'))
  await flushPromises()
  expect(putPathPwd).toHaveBeenCalledOnce()
  expect(files.updateFileList).toHaveBeenCalledOnce()
  expect(settings.updateUserRootPath).toHaveBeenCalledOnce()
  expect(settings.updateUserRootPath).toHaveBeenCalledWith('/new')
})

it('切换存储源后旧列表失败不弹密码框，当前源配置失败仍显示文件', async () => {
  const old = requests(),
    fresh = requests()
  loadFile()
  key.value = 'second'
  expect(config.mock.calls[0][1].aborted).toBe(true)
  loadFile()
  old.listing.reject({ data: { code: '41020' } })
  old.setting.resolve(folder('/old'))
  fresh.setting.reject(new Error('offline'))
  fresh.listing.resolve(entry('second'))
  await flushPromises()
  expect(prompt).not.toHaveBeenCalled()
  expect(errorState.value).toBeNull()
  expect(files.updateFileList).toHaveBeenCalledWith(entry('second').data.files)
  expect(settings.updateFolderConfig).not.toHaveBeenCalled()
})

it('同存储源不等待配置，进入另一目录后忽略迟到的设置', async () => {
  files.oldStorageKey = 'local'
  const { listing, setting } = requests()
  loadFile({ init: true })
  listing.resolve(entry('now'))
  await flushPromises()
  loadFile({ init: true })
  expect(loading.value).toBe(false)
  expect(directoryConfigState.value).toBe('pending')
  expect(files.updateFileList).toHaveBeenCalledOnce()
  path.value = '/next'
  setting.resolve(folder('/late'))
  await flushPromises()
  expect(settings.updateFolderConfig).not.toHaveBeenCalled()
})

it('加密目录失败不应用先返回的配置，输入密码后重新请求两者', async () => {
  const locked = requests(),
    retry = requests()
  loadFile()
  locked.setting.resolve(folder('/locked'))
  locked.listing.reject({ response: { status: 403, data: { code: '41020' } } })
  await flushPromises()
  expect(settings.updateFolderConfig).not.toHaveBeenCalled()
  expect(config.mock.calls[0][1].aborted).toBe(true)
  prompt.mock.calls[0][0]('input', false)
  expect(config.mock.calls[1][0].password).toBe('input')
  retry.listing.resolve(entry('allowed'))
  retry.setting.resolve(folder('/ok'))
  await flushPromises()
  expect(settings.updateUserRootPath).toHaveBeenCalledWith('/ok')
  expect(directoryConfigState.value).toBe('ready')
})

it.each([
  [
    { response: { status: 403, data: { code: '41018', msg: '缺少「列出文件」权限' } } },
    '没有预览此文件的权限',
  ],
  [{ data: { code: '41019', msg: '文件目录无访问权限' } }, '没有预览此文件的权限'],
  [{ response: { status: 403 } }, '没有预览此文件的权限'],
  [{ response: { status: 404 } }, '文件不存在或已被移动'],
  [new Error('offline'), '文件预览失败，请稍后重试'],
])('列表和配置失败都按原因提示预览错误 %#', async (error, expected) => {
  const first = requests()
  loadFile()
  first.listing.reject(error)
  first.setting.resolve(folder('/'))
  await flushPromises()
  expect(previewErrors[errorState.value.mode]).toBe(expected)
  const retry = requests()
  loadFile()
  retry.listing.resolve(entry('test'))
  retry.setting.reject(error)
  await flushPromises()
  expect(errorState.value).toBeNull()
  expect(previewErrors[configFailure.value.mode]).toBe(expected)
})

it('同源配置失败后不沿用旧权限，重试仅获取配置且不能污染其他目录', async () => {
  files.oldStorageKey = 'local'
  const { listing, setting } = requests()
  loadFile()
  listing.resolve(entry('shown'))
  await flushPromises()
  expect(settings.invalidateFolderConfig).toHaveBeenCalledOnce()
  setting.reject(new Error('offline'))
  await flushPromises()
  expect(configFailure.value.message).toBe('offline')
  expect(directoryConfigState.value).toBe('idle')
  const retry = deferred()
  config.mockReturnValueOnce(retry.promise)
  configFailure.value.retry()
  expect(list).toHaveBeenCalledOnce()
  expect(config).toHaveBeenCalledTimes(2)
  path.value = '/other'
  retry.resolve(folder('/wrong'))
  await flushPromises()
  expect(configFailure.value).toBeNull()
  expect(settings.updateFolderConfig).not.toHaveBeenCalled()
})

it('直达真实父目录时，后到的授权列表合并挂载点并替换同名行', async () => {
  const { listing, setting } = requests()
  loadFile()
  listing.resolve(entry('子盘'))
  setting.resolve(folder('/alice'))
  await flushPromises()
  mountTree.value = createMountTree([
    { key: 'local', name: '本机', mountPath: '/资料' },
    { key: 'child', name: '云端', mountPath: '/资料/子盘' },
  ])
  storageListLoaded.value = true
  await flushPromises()
  expect(files.updateFileList.mock.lastCall[0]).toMatchObject([
    { type: 'BACK', mountHref: '/' },
    { type: 'ROOT', name: '子盘', path: 'child' },
  ])
  expect(list).toHaveBeenCalledOnce()
})
