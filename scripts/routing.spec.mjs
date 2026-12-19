import { expect, it, vi } from 'vitest'
import { router } from '~/modules/router'
import {
  getStorageKeyFormatError,
  createStorageKeyRule,
} from '~/composables/admin/storage/storage-key-rule'
import { existStorageKeyReq } from '~/api/admin/admin-storage'
vi.mock('~/extensions/load', () => ({ extensionRoutes: [], loadExtensions: async () => [] }))
vi.mock('~/composables/useToast', () => ({ useToast: vi.fn() }))
vi.mock('~/api/admin/admin-storage', () => ({ existStorageKeyReq: vi.fn() }))

it.each(['/admin/storage-edit/7', '/login/key', '/register/key', '/404', '/share/abc'])(
  '固定地址 %s 优先于存储源',
  (url) => {
    const route = router.resolve(url)
    expect(route.matched.length).toBeGreaterThan(0)
    expect(route.params.storageKey).toBeUndefined()
    expect(getStorageKeyFormatError(url.split('/')[1].toUpperCase())).toMatch(/系统/)
  }
)
it('分享标识和文件路径各自只解码一次', () => {
  expect(router.resolve('/share/a%2Bb').params.shareKey).toBe('a+b')
  expect(router.resolve('/team-1/%E5%9B%BE%20a%23b/%252F').params).toMatchObject({
    storageKey: 'team-1',
    fullpath: ['图 a#b', '%2F'],
  })
})
it('未改动别名不查询重复，新别名校验冲突', async () => {
  const rule = createStorageKeyRule({ currentKey: 'team' })
  const validate = (value) => new Promise((resolve) => rule.validator({}, value, resolve))
  expect(await validate('team')).toBeUndefined()
  expect(await validate('a/b')).toBeInstanceOf(Error)
  expect(existStorageKeyReq).not.toHaveBeenCalled()
  existStorageKeyReq.mockResolvedValue({ data: true })
  expect(await validate('new-team')).toBeInstanceOf(Error)
  expect(existStorageKeyReq).toHaveBeenCalledWith({ storageKey: 'new-team' })
})

it('直链前缀和别名共用 64 字符边界，默认前缀只在直链场景允许', () => {
  const opts = { label: '直链前缀', allowedSystemNames: ['directlink'] }
  expect(getStorageKeyFormatError('x'.repeat(64), opts)).toBeUndefined()
  expect(getStorageKeyFormatError('x'.repeat(65), opts)).toMatch(/直链前缀.*64/)
  expect(getStorageKeyFormatError('x'.repeat(65))).toMatch(/存储源别名.*64/)
  expect(getStorageKeyFormatError('DirectLink', opts)).toBeUndefined()
  expect(getStorageKeyFormatError('DirectLink')).toMatch(/系统/)
})

it('别名查重失败会结束校验并允许重试', async () => {
  const rule = createStorageKeyRule()
  const validate = () => new Promise((resolve) => rule.validator({}, 'example', resolve))
  existStorageKeyReq
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ data: false })
  expect((await validate()).message).toMatch(/重试/)
  expect(await validate()).toBeUndefined()
})
