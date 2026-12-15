import { it, expect, vi, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { getToken, setToken, clearToken } from '~/utils/auth'
import { constant } from '~/constant'
import {
  useAccountOrGuestPreference,
  startUserPreferenceSync,
} from '~/composables/user-preference/useUserPreferenceSync'
import { batchSaveUserPreferencesReq, listUserPreferencesReq } from '~/api/home/user-preference'
import client from '~/http'
import { deferred } from './deferred.mjs'

vi.mock('~/api/home/user-preference', () => ({
  batchSaveUserPreferencesReq: vi.fn(),
  listUserPreferencesReq: vi.fn(async () => ({ data: {} })),
}))
vi.mock('~/components/messageBox/messageBox', () => ({ default: {} }))
vi.mock('~/extensions/registry', () => ({}))
vi.mock('~/modules/pinia', () => ({ pinia: {} }))
vi.mock('element-plus', () => ({ ElMessage: vi.fn() }))
vi.mock('~/stores/global-config', () => ({
  default: () => ({ zfileConfig: { baseUrl: '' }, serverAddress: 'test' }),
}))

afterEach(() => {
  vi.unstubAllGlobals()
  clearToken()
})
it.each([
  [constant.responseCode.UNAUTHORIZED, '/login', null],
  [constant.responseCode.PASSWORD_EXPIRED, '/force-change-password', 'session'],
])('登录状态错误 %s 保留原地址并按需清理凭据', async (code, target, token) => {
  vi.stubGlobal('constant', constant)
  setToken('persisted')
  setToken('session', true)
  const location = { pathname: '/team/a', search: '?q=1', hash: '#here', href: '' }
  vi.stubGlobal('window', {
    location,
    localStorage,
    sessionStorage,
    dispatchEvent: window.dispatchEvent.bind(window),
  })
  const fail = { response: { status: 401, config: {}, data: { code } } }
  await expect(
    client.get('/api/session-' + code, {
      adapter: async () => {
        throw fail
      },
    })
  ).rejects.toBe(fail)
  expect(location.href).toBe(target + '?redirect=' + encodeURIComponent('/team/a?q=1#here'))
  expect(getToken()).toBe(token)
})

it('切换账号忽略迟到偏好，保存失败保留本地选择，退出恢复游客值', async () => {
  const old = deferred()
  listUserPreferencesReq
    .mockReturnValueOnce(old.promise)
    .mockResolvedValueOnce({ data: { speed: 2 } })
  const guest = ref(1.25)
  const speed = useAccountOrGuestPreference('speed', guest, 1)
  setToken('first')
  startUserPreferenceSync()
  setToken('second')
  await flushPromises()
  expect(speed.value).toBe(2)
  old.resolve({ data: { speed: 3 } })
  await flushPromises()
  expect(speed.value).toBe(2)
  const error = new Error('offline')
  batchSaveUserPreferencesReq.mockRejectedValueOnce(error)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  speed.value = 1.5
  await flushPromises()
  expect(batchSaveUserPreferencesReq).toHaveBeenCalledWith({ speed: 1.5 })
  expect(speed.value).toBe(1.5)
  clearToken()
  expect(speed.value).toBe(1.25)
  expect(guest.value).toBe(1.25)
})
