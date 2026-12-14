import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { useUploadService } from '~/services/upload/UploadService'
import { prepareUploadFileReq as prepare } from '~/api/home/file-operator'
import { getUploadAdapter } from '~/services/upload/adapters'
import { deferred } from './deferred.mjs'

vi.mock('~/api/home/file-operator', () => ({
  prepareUploadFileReq: vi.fn(),
  uploadFileReq: vi.fn(),
  uploadEmptyFileReq: vi.fn(),
}))
vi.mock('~/services/upload/adapters', () => ({ getUploadAdapter: vi.fn() }))
vi.mock('~/stores/storage-config', () => ({
  default: () => ({
    globalConfig: { maxFileUploads: 1, tusUploadUri: '/tus' },
    folderConfig: { metadata: { uploadType: 'PROXY' } },
  }),
}))
vi.mock('~/stores/global-config', () => ({ default: () => ({ zfileConfig: { baseUrl: '' } }) }))
vi.mock('~/composables/useRouterData', () => ({
  default: () => ({ currentPath: { value: '/changed' }, storageKey: { value: 'another' } }),
}))
vi.mock('~/utils', async () => ({
  fileSizeFormat: (await import('~/utils/models/file')).fileSizeFormat,
  removeDuplicateSeparator: (path) => path,
}))
const service = useUploadService()
const enqueue = () =>
  service.beforeUpload(new File(['abc'], 'a.txt'), '/docs', 'team', 'PROXY', true)
const handle = {
  pause: vi.fn(),
  resume: vi.fn(),
  cancel: vi.fn(),
  dispose: vi.fn(),
  complete: vi.fn(),
}
const adapter = vi.fn(() => handle)
beforeEach(() => {
  vi.clearAllMocks()
  prepare.mockResolvedValue({ data: {} })
  getUploadAdapter.mockReturnValue(adapter)
})
afterEach(() => {
  service.cancelAllTasks()
  service.clearFinishedTasks()
  service.clearErrorTasks()
})

it('暂停续传复用原任务，取消后释放上传句柄', async () => {
  enqueue()
  await flushPromises()
  const [task] = service.getTaskList()
  expect(adapter).toHaveBeenCalledOnce()
  adapter.mock.calls[0][0].onProgress({ loaded: 1, total: 3 })
  expect(task.loaded).toBe(1)
  service.pauseTask(task.index)
  expect(task.paused).toBe(true)
  expect(handle.pause).toHaveBeenCalledOnce()
  service.resumeTask(task.index)
  expect(handle.resume).toHaveBeenCalledOnce()
  expect(prepare).toHaveBeenCalledOnce()
  expect(task.status).toBe('uploading')
  service.cancelTask(task.index)
  expect(handle.cancel).toHaveBeenCalledOnce()
  expect(service.getTaskList()).toHaveLength(0)
})
it('重名后选择重命名，失败重试仍保留最终文件名、上传位置和策略', async () => {
  prepare.mockRejectedValueOnce({ response: { status: 409, data: { code: '41050' } } })
  enqueue()
  await flushPromises()
  const [task] = service.getTaskList()
  expect(task.status).toBe('conflict')
  expect(adapter).not.toHaveBeenCalled()
  service.resolveConflict(task.index, 'rename', 'b.txt')
  await flushPromises()
  const ctx = adapter.mock.calls[0][0]
  expect(ctx.task.name).toBe('b.txt')
  ctx.onError(new Error('offline'))
  expect(task.status).toBe('error')
  service.retryTask(task)
  await flushPromises()
  expect(prepare).toHaveBeenLastCalledWith(
    expect.objectContaining({
      name: 'b.txt',
      conflictStrategy: 'rename',
      storageKey: 'team',
      path: '/docs',
    }),
    expect.anything()
  )
  adapter.mock.calls[1][0].onSuccess()
  expect(service.getTaskList()[0].status).toBe('finished')
  expect(handle.complete).toHaveBeenCalledOnce()
})
it('准备阶段取消的任务不能在响应到达后重新发起上传', async () => {
  const pending = deferred()
  prepare.mockReturnValueOnce(pending.promise)
  enqueue()
  service.cancelTask(service.getTaskList()[0].index)
  pending.resolve({ data: {} })
  await flushPromises()
  expect(adapter).not.toHaveBeenCalled()
  expect(service.getTaskList()).toHaveLength(0)
})

it('创建适配器时取消会释放晚到的句柄，忽略迟到的成功和失败事件', async () => {
  const pending = deferred()
  adapter.mockReturnValueOnce(pending.promise)
  const event = vi.fn()
  service.on('task:success', event)
  service.on('task:error', event)
  try {
    enqueue()
    await flushPromises()
    const ctx = adapter.mock.calls[0][0]
    service.cancelTask(ctx.task.index)
    pending.resolve(handle)
    await flushPromises()
    expect(handle.cancel).toHaveBeenCalledOnce()
    ctx.onSuccess()
    ctx.onError(new Error('late'))
    expect(event).not.toHaveBeenCalled()
  } finally {
    service.off('task:success', event)
    service.off('task:error', event)
  }
})
