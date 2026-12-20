import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createActionDefs } from '~/composables/file/useFileActions.defs'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileLink from '~/composables/file/useFileLink'
import { useManualCopyDialog } from '~/composables/useManualCopyDialog'
import { batchGeneratePathLinkReq } from '~/api/home/home'
import { deferred } from './deferred.mjs'

const { permission, storageKey } = vi.hoisted(() => ({
  permission: { pathLink: true },
  storageKey: { value: 'docs' },
}))
vi.mock('~/stores/storage-config', () => ({ default: () => ({ permission }) }))
vi.mock('~/composables/useRouterData', () => ({ default: () => ({ storageKey }) }))
vi.mock('~/composables/file/useFileLoading', () => ({
  default: () => ({ isNavigationTarget: () => false }),
}))
vi.mock('~/api/home/home', () => ({ batchGeneratePathLinkReq: vi.fn() }))
vi.mock('~/utils', async () => ({
  concatPath: (...parts) => parts.join('/'),
  ...(await import('~/utils/models/util')),
}))

const selection = useFileSelect()
const file = { type: 'FILE', name: 'a #1.txt', path: '/a' }
const toast = { success: vi.fn(), error: vi.fn(), warning: vi.fn() }
const writeText = vi.fn()
const result = (...links) => ({ data: links.map((address) => ({ address })) })
const linkMenu = createActionDefs({}).find((action) => action.key === 'getLink')
const items = () => linkMenu.getSubItems({ permission, handlers: useFileLink() })

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('useToast', () => toast)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  permission.pathLink = true
  storageKey.value = 'docs'
  selection.selectRowsChange([file])
})
afterEach(() => {
  selection.clearSelection()
  useFileLink().closeGenerateLinkResultDialog()
  useManualCopyDialog().close()
})

it('右键菜单和操作条共用获取直链权限，保留原弹窗入口', async () => {
  expect(linkMenu.modes).toEqual(['normal', 'mobile'])
  const [copy, show] = items()
  expect([copy.label, show.label]).toEqual(['复制直链', '获取直链'])
  expect(copy.permissions).toEqual(show.permissions)
  permission.pathLink = false
  expect(items()).toEqual([])
  await copy.handler()
  expect(batchGeneratePathLinkReq).not.toHaveBeenCalled()
  permission.pathLink = true
  show.handler()
  expect(useFileLink().generateLinkResultDialogVisible.value).toBe(true)
})

it('单选直接复制直链，不打开生成弹窗', async () => {
  batchGeneratePathLinkReq.mockResolvedValue(result('https://example.test/d/a'))
  await items()[0].handler()
  expect(writeText).toHaveBeenCalledWith('https://example.test/d/a')
  expect(toast.success).toHaveBeenCalledWith('直链已复制')
  expect(useFileLink().generateLinkResultDialogVisible.value).toBe(false)
})

it('多选按点击时的路径顺序请求，逐行复制', async () => {
  selection.selectRowsChange([file, { ...file, path: '/b' }])
  const request = deferred()
  batchGeneratePathLinkReq.mockReturnValue(request.promise)
  const copy = items()[0].handler()
  selection.clearSelection()
  request.resolve(result('first', 'second'))
  await copy
  expect(batchGeneratePathLinkReq).toHaveBeenCalledWith({
    storageKey: 'docs',
    paths: ['/a/a #1.txt', '/b/a #1.txt'],
    expireTime: 0,
  })
  expect(writeText).toHaveBeenCalledWith('first\nsecond')
  expect(toast.success).toHaveBeenCalledWith('全部直链已复制')
})

it('链接缺失或网络失败时保留剪贴板内容', async () => {
  selection.selectRowsChange([file, { ...file, path: '/b' }])
  batchGeneratePathLinkReq.mockResolvedValueOnce(result('first')).mockRejectedValueOnce(new Error())
  await items()[0].handler()
  await items()[0].handler()
  expect(writeText).not.toHaveBeenCalled()
  expect(toast.error).toHaveBeenCalledTimes(2)
})

it('先前请求迟到时不会覆盖后一次复制的内容', async () => {
  const old = deferred()
  batchGeneratePathLinkReq.mockReturnValueOnce(old.promise).mockResolvedValueOnce(result('new'))
  const first = items()[0].handler()
  selection.selectRowsChange([{ ...file, name: 'new.txt' }])
  await items()[0].handler()
  old.resolve(result('old'))
  await first
  expect(writeText).toHaveBeenCalledTimes(1)
  expect(writeText).toHaveBeenCalledWith('new')
})

it('浏览器拒绝写入时使用手动复制窗口', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  writeText.mockRejectedValue(new Error())
  batchGeneratePathLinkReq.mockResolvedValue(result('direct'))
  await items()[0].handler()
  expect(useManualCopyDialog().content.value).toBe('direct')
  expect(toast.success).not.toHaveBeenCalled()
})

it.each(['切换存储源', '失去权限'])('%s 后不再复制旧请求的结果', async (change) => {
  const request = deferred()
  batchGeneratePathLinkReq.mockReturnValue(request.promise)
  const copy = items()[0].handler()
  if (change === '切换存储源') storageKey.value = 'other'
  else permission.pathLink = false
  request.resolve(result('old'))
  await copy
  expect(writeText).not.toHaveBeenCalled()
})

it('文件夹混选时不复制其中部分文件的链接', async () => {
  selection.selectRowsChange([file, { type: 'FOLDER', path: '/', name: 'folder' }])
  expect(linkMenu.selectionVisible(selection.selectStatistics.value)).toBe(false)
  await useFileLink().copyPathLinks()
  expect(batchGeneratePathLinkReq).not.toHaveBeenCalled()
  expect(writeText).not.toHaveBeenCalled()
})
