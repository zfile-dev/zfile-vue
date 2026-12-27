import { beforeEach, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { deferred } from './deferred.mjs'

const routeRef = ref({ params: { shareKey: 'sample' }, query: {} })
const loading = ref(false)
const list = vi.fn()
const files = { fileListSource: [], updateFileList: vi.fn() }
const settings = {
  globalConfig: {},
  folderConfig: {},
  updateFolderConfig: vi.fn(),
  clearShareRuntime: vi.fn(),
}
vi.mock('~/api/home/share', () => ({ getShareFileListReq: list }))
vi.mock('~/composables/file/useFilePwd', () => ({ default: () => ({ getSharePathPwd: () => '' }) }))
vi.mock('~/composables/file/useFileLoading', () => ({
  default: () => ({ loading, firstLoading: ref(false) }),
}))
vi.mock('~/composables/useRouterData', () => ({ default: () => ({ routeRef }) }))
vi.mock('~/stores/file-data', () => ({ default: () => files }))
vi.mock('~/stores/storage-config', () => ({ default: () => settings }))
vi.mock('~/utils', () => ({
  getParentPath: () => '/',
  getPathBaseName: (path) => path.split('/').pop(),
}))
vi.mock('~/utils/login-redirect', () => ({}))
vi.mock('~/composables/share/shareAccessError', () => ({ getShareLinkError: () => null }))

const { default: useShareData } = await import('~/composables/share/useShareData')
const share = useShareData()
const response = (name) => ({
  data: { fileItemList: [{ type: 'FILE', name }], permission: { preview: true } },
})
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('useToast', () => ({ error: vi.fn() }))
  vi.stubGlobal('constant', {
    responseCode: {
      SHARE_LOGIN_REQUIRED: 'login',
      INVALID_PASSWORD: 'bad',
      REQUIRED_PASSWORD: 'prompt',
    },
  })
  share.clearShareRuntime()
})
it('过期的排序响应不覆盖较新的分享列表和权限', async () => {
  const old = deferred()
  list.mockReturnValueOnce(old.promise).mockResolvedValueOnce(response('latest'))
  const first = share.loadShareFiles()
  await share.loadShareFiles()
  old.resolve(response('old'))
  await first
  expect(files.updateFileList).toHaveBeenCalledOnce()
  expect(files.updateFileList.mock.calls[0][0][0].name).toBe('latest')
  expect(settings.updateFolderConfig).toHaveBeenCalledOnce()
})
it('旧请求出错不结束新加载，退出后不接收迟到的分享数据', async () => {
  const old = deferred(),
    latest = deferred()
  list.mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
  const first = share.loadShareFiles(),
    second = share.loadShareFiles()
  old.reject(new Error('old failure'))
  await first
  expect(loading.value).toBe(true)
  share.clearShareRuntime()
  latest.resolve(response('late'))
  await second
  expect(files.updateFileList).not.toHaveBeenCalled()
  expect(settings.updateFolderConfig).not.toHaveBeenCalled()
})

it('首次读取失败可重试，同路径刷新失败才保留已有文件', async () => {
  const fail = { response: { data: { code: '500', msg: '读取失败' } } }
  list
    .mockRejectedValueOnce(fail)
    .mockResolvedValueOnce(response('new'))
    .mockRejectedValueOnce(fail)
    .mockRejectedValueOnce(fail)
  await share.loadShareFiles()
  expect(share.listFailure.value).toEqual({ message: '读取失败', keepList: false })
  await share.retryList()
  expect(share.listFailure.value).toBeNull()
  files.fileListSource = [{ name: 'new' }]
  await share.loadShareFiles()
  expect(share.listFailure.value.keepList).toBe(true)
  await share.loadShareFiles('/other')
  expect(share.listFailure.value.keepList).toBe(false)
})

it('分享预览用请求目录匹配列表，服务端补全开头的斜杠不影响定位', async () => {
  list.mockResolvedValueOnce({ data: { ...response('file.txt').data, currentPath: '/sub + #%' } })
  await share.loadShareFiles('sub + #%')
  expect(share.lastSuccessPath.value).toBe('sub + #%')
  share.clearShareRuntime()
  expect(share.lastSuccessPath.value).toBeUndefined()
})
