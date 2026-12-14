import { it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileDelete from '~/composables/file/file-operator/useFileDelete'
import useFileMoveAndCopy from '~/composables/file/file-operator/useFileMoveAndCopy'
import * as requests from '~/api/home/file-operator'
import selectFolder from '~/components/file/selectFolder'
import MessageBox from '~/components/messageBox/messageBox'

const env = vi.hoisted(() => ({ refresh: vi.fn(), open: vi.fn(), success: vi.fn() }))
vi.mock('~/api/home/file-operator', () => ({
  batchDeleteReq: vi.fn(),
  moveFileReq: vi.fn(),
  moveFolderReq: vi.fn(),
  copyFileReq: vi.fn(),
  copyFolderReq: vi.fn(),
}))
vi.mock('~/api/home/home', () => ({ loadFileListReq: async () => ({ data: { files: [] } }) }))
vi.mock('~/stores/storage-config', () => ({
  default: () => ({
    permission: { copy: true, move: true, delete: true },
    folderConfig: { metadata: { supportDeleteNotEmptyFolder: true } },
  }),
}))
vi.mock('~/composables/useRouterData', () => ({
  default: () => ({ storageKey: ref('team'), currentPath: ref('/docs') }),
}))
vi.mock('~/composables/file/useFilePwd', () => ({
  default: () => ({ getPathPwd: (path) => 'key-' + path }),
}))
vi.mock('~/composables/file/useFileData', () => ({ default: () => ({ loadFile: env.refresh }) }))
vi.mock('~/composables/file/useFileLoading', () => ({
  default: () => ({ isNavigationTarget: () => false }),
}))
vi.mock('~/composables/file/useBatchOperatorResult', () => ({
  default: () => ({ open: env.open }),
}))
vi.mock('~/components/messageBox/messageBox', () => ({ default: { confirm: vi.fn() } }))
vi.mock('~/composables/useBlockingTask', () => ({ runBlockingTask: (job) => job() }))
vi.mock('~/components/file/selectFolder', () => ({ default: vi.fn() }))
vi.mock('~/components/file/upload/openConflictDialog', () => ({ openConflictDialog: vi.fn() }))
vi.mock('~/utils', () => ({
  concatPath: (a, b) => a + '/' + b,
  formatPathForDisplay: (path) => path,
}))

const selection = useFileSelect()
const file = { name: 'a', path: '/docs', type: 'FILE' }
const folder = { name: 'b', path: '/docs', type: 'FOLDER' }
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('useToast', () => ({ success: env.success, warning: vi.fn(), error: vi.fn() }))
  selection.selectRowsChange([file, folder])
})
afterEach(() => selection.clearSelection())

it('确认删除时使用原选择快照，部分失败按路径匹配类型并刷新列表', async () => {
  requests.batchDeleteReq.mockResolvedValue({
    data: [
      { name: 'b', path: '/docs', success: false },
      { name: 'a', path: '/docs', success: true },
    ],
  })
  useFileDelete().batchDelete()
  selection.clearSelection()
  MessageBox.confirm.mock.calls[0][2].callback('confirm')
  await flushPromises()
  expect(requests.batchDeleteReq).toHaveBeenCalledWith({
    storageKey: 'team',
    deleteItems: [
      expect.objectContaining({ name: 'a' }),
      expect.objectContaining({ name: 'b', sourceFolderPassword: 'key-/docs/b' }),
    ],
  })
  expect(env.open).toHaveBeenCalledWith(
    [
      { ...folder, success: false },
      { ...file, success: true },
    ],
    '删除'
  )
  expect(env.refresh).toHaveBeenCalledOnce()
  expect(env.success).not.toHaveBeenCalled()
})
it.each([
  ['move', '移动'],
  ['copy', '复制'],
])('%s 一个批次失败不阻断后续批次，展示汇总后关闭并刷新', async (method, title) => {
  const controller = { close: vi.fn(), setLoading: vi.fn() }
  selectFolder.mockResolvedValue({ value: '/target', controller })
  requests[method + 'FileReq'].mockRejectedValue(new Error('offline'))
  requests[method + 'FolderReq'].mockResolvedValue({
    data: [{ name: 'b', path: '/docs', success: true }],
  })
  useFileMoveAndCopy()[method + 'To']()
  await flushPromises()
  expect(requests[method + 'FolderReq']).toHaveBeenCalledWith(
    expect.objectContaining({ storageKey: 'team', targetPath: '/target', nameList: ['b'] })
  )
  expect(env.open).toHaveBeenCalledWith(
    [
      expect.objectContaining({ ...file, success: false }),
      expect.objectContaining({ ...folder, success: true }),
    ],
    title
  )
  expect(controller.close).toHaveBeenCalledOnce()
  expect(controller.setLoading).toHaveBeenLastCalledWith(false)
  expect(env.refresh).toHaveBeenCalledOnce()
  expect(env.success).not.toHaveBeenCalled()
})
it('列表刷新后只保留同路径同类型且仍可见的选中项', () => {
  const dispose = selection.registerActiveView({
    type: 'list',
    selectableItems: ref([{ ...file }, { ...folder, path: '/other' }]),
  })
  try {
    expect(selection.selectRows.value).toEqual([file])
  } finally {
    dispose()
  }
})
