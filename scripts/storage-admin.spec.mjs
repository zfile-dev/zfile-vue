import { deferred } from './deferred.mjs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import Sortable from 'sortablejs'
import useStorageList from '~/composables/admin/storage/storage-list'
import { loadStorageListReq, storageSortReq, switchEnableReq } from '~/api/admin/admin-storage'
vi.mock('sortablejs', () => ({
  default: { create: vi.fn(() => ({ destroy: vi.fn(), option: vi.fn() })) },
}))
vi.mock('~/utils', () => ({ isMobile: { value: false } }))
vi.mock('~/composables/admin/useAdminBatchDelete', () => ({ confirmAdminDelete: vi.fn() }))
vi.mock('~/composables/admin/storage/storage-copy', () => ({
  default: () => ({ openDialog: vi.fn() }),
}))
vi.mock('~/composables/usePinyinSelectFilter', () => ({ buildPinyinSearchIndex: async () => ({}) }))
vi.mock('~/components/messageBox/messageBox', () => ({
  default: { confirm: (_, __, options) => options.callback('confirm') },
}))
vi.mock('~/api/admin/admin-storage', () => ({
  loadStorageListReq: vi.fn(),
  storageSortReq: vi.fn(),
  switchEnableReq: vi.fn(),
}))

let wrapper
beforeEach(() => {
  vi.stubGlobal('useToast', () => ({ success: vi.fn() }))
})
afterEach(() => {
  wrapper?.unmount()
  vi.clearAllMocks()
})

async function mountStorage() {
  loadStorageListReq.mockResolvedValueOnce({
    data: [1, 2].map((id) => ({ id, orderNum: id - 1, type: {}, enable: false })),
  })
  wrapper = mount({
    setup() {
      const grid = ref(null)
      return { grid, ...useStorageList({}, grid) }
    },
    template: '<div ref="grid"/>',
  })
  await wrapper.vm.init()
  return wrapper.vm
}

it('连续拖动按提交顺序保存，末次失败恢复最后确认的顺序', async () => {
  const list = await mountStorage()
  const pending = deferred()
  storageSortReq.mockReturnValueOnce(pending.promise).mockRejectedValueOnce(new Error('保存失败'))
  loadStorageListReq.mockRejectedValueOnce(new Error('刷新失败'))
  const drag = Sortable.create.mock.calls.at(-1)[1].onEnd
  drag({ oldIndex: 0, newIndex: 1 })
  drag({ oldIndex: 1, newIndex: 0 })
  await flushPromises()
  expect(storageSortReq).toHaveBeenCalledTimes(1)
  expect(storageSortReq.mock.calls[0][0].map((row) => row.id)).toEqual([2, 1])
  pending.resolve()
  await flushPromises()
  expect(storageSortReq.mock.calls[1][0]).toEqual([
    { id: 1, orderNum: 1 },
    { id: 2, orderNum: 0 },
  ])
  expect(list.storageList.map((row) => row.id)).toEqual([2, 1])
  expect(list.loadError).toBe('刷新失败')
})

it('启用后驱动初始化失败，同步已提交的状态与错误原因', async () => {
  const list = await mountStorage()
  switchEnableReq.mockRejectedValueOnce(new Error('初始化失败'))
  const saved = {
    id: 1,
    type: {},
    enable: true,
    initializationInfo: { success: false, msg: '连接失败' },
  }
  loadStorageListReq.mockResolvedValueOnce({ data: [saved] })
  list.switchEnableStatus(list.storageList[0])
  await flushPromises()
  expect(list.storageList).toEqual([saved])
})
