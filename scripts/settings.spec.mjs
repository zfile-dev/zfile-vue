import { it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { reactive, ref } from 'vue'
import useAdminSettingsForm from '~/composables/admin/useAdminSettingsForm'
import { changedFields } from '~/composables/admin/useSnapshotDirty'
import { turnstileErrors, inIntegerRange } from '~/composables/admin/settingValidation'
import useSettingsTurnstile from '~/composables/admin/useSettingsTurnstile'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import { ConfigRefreshError, saveAdminConfig, readAdminConfig } from '~/api/admin/config-state'
import { setToken, clearToken } from '~/utils/auth'
import { deferred } from './deferred.mjs'
import { loadViewConfigReq, updateViewSettingReq } from '~/api/admin/admin-setting'
import request from '~/http/request'

vi.mock('~/composables/admin/useUnsavedChangesGuard', () => ({ default: vi.fn() }))
vi.mock('~/composables/auth/useTurnstile', () => ({ default: () => env.widget }))
vi.mock('~/http/request', () => ({ default: vi.fn() }))

const env = vi.hoisted(() => ({
  store: { configs: {}, updateConfig: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))
vi.mock('~/stores/admin-config', () => ({ useAdminConfigStore: () => env.store }))
vi.mock('~/stores/global-config', () => ({ default: () => ({ zfileConfig: { baseUrl: '' } }) }))
vi.mock('~/modules/pinia', () => ({ pinia: {} }))
vi.mock('~/stores/storage-config', () => ({ default: () => ({ updateGlobalConfig: vi.fn() }) }))
vi.mock('~/composables/useToast', () => ({ useToast: () => env.toast }))
vi.mock('~/api/home/home', () => ({ loadGlobalSiteConfigReq: async () => ({ data: {} }) }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('useToast', () => env.toast)
  clearToken()
})

it('保存失败保留草稿，重试期间拦截重复提交，成功后更新基准', async () => {
  let state
  const load = vi
    .fn()
    .mockResolvedValueOnce({ data: { name: 'old', other: 3 } })
    .mockResolvedValue({ data: { name: 'new', other: 3 } })
  const pending = deferred()
  const save = vi.fn().mockRejectedValueOnce(new Error('busy')).mockReturnValueOnce(pending.promise)
  const wrapper = mount({
    setup() {
      state = useAdminConfigPage(load, save, ref(null))
      return () => null
    },
  })
  try {
    await flushPromises()
    state.configData.value.name = 'new'
    await expect(state.saveData({ name: 'new' })).rejects.toThrow('busy')
    expect(state.dirty.value).toBe(true)
    expect(state.configData.value.name).toBe('new')
    expect(env.toast.success).not.toHaveBeenCalled()
    const retry = state.saveData({ name: 'new' })
    expect(await state.saveData({ name: 'again' })).toBe(false)
    expect(save.mock.calls).toEqual([[{ name: 'new' }], [{ name: 'new' }]])
    pending.resolve()
    expect(await retry).toBe(true)
    expect(state.dirty.value).toBe(false)
    expect(state.getSaved()).toEqual({ name: 'new', other: 3 })
    expect(env.toast.success).toHaveBeenCalledOnce()
  } finally {
    wrapper.unmount()
  }
})

it('写入成功后重载失败携带原始错误，其他刷新继续执行', async () => {
  const cause = new Error('refresh')
  const other = vi.fn()
  const result = saveAdminConfig(Promise.resolve(), [
    async () => {
      throw cause
    },
    other,
  ])
  await expect(result).rejects.toBeInstanceOf(ConfigRefreshError)
  await expect(result).rejects.toMatchObject({ cause: { errors: [cause] } })
  expect(other).toHaveBeenCalledOnce()
  expect(env.toast.error).toHaveBeenCalledOnce()
})

it('同一账号共享在途读取，切换后拒绝旧数据写入配置缓存', async () => {
  setToken('first')
  const old = deferred()
  const request = vi.fn(() => old.promise)
  const first = readAdminConfig('site', request)
  expect(readAdminConfig('site', request)).toBe(first)
  setToken('second')
  await readAdminConfig('site', async () => ({ data: { name: 'second' } }))
  old.resolve({ data: { name: 'first' } })
  await first
  expect(env.store.updateConfig.mock.calls).toEqual([['site', { name: 'second' }]])
  clearToken()
})

it('文件收藏随显示设置保存，只提交变动字段且刷新失败后不重复写入', async () => {
  const failed = new Error('reload failed')
  request
    .mockResolvedValueOnce({ data: { favoriteEnabled: true, fileTreeEnabled: true } })
    .mockResolvedValueOnce({ data: null })
    .mockRejectedValueOnce(failed)
    .mockResolvedValueOnce({ data: {} })
  let state
  const wrapper = mount({
    setup() {
      state = useAdminConfigPage(loadViewConfigReq, updateViewSettingReq, undefined, {
        cacheKey: 'admin-config-view',
        partialForm: true,
      })
      return () => null
    },
  })
  try {
    await flushPromises()
    state.configData.value.favoriteEnabled = false
    expect(state.dirty.value).toBe(true)
    expect(request).toHaveBeenCalledTimes(1)
    expect(await state.saveData()).toBe(false)
    expect(state.refreshFailed.value).toBe(true)
    expect(state.configData.value.favoriteEnabled).toBe(false)
    expect(state.dirty.value).toBe(false)
    expect(await state.saveData()).toBe(false)
    const writes = request.mock.calls
      .map(([config]) => config)
      .filter((config) => config.method !== 'get')
    expect(writes).toEqual([
      {
        url: '/api/admin/config/view',
        method: 'put',
        data: { favoriteEnabled: false },
      },
    ])
    expect(env.toast.error).toHaveBeenCalledOnce()
    expect(env.toast.success).not.toHaveBeenCalled()
  } finally {
    wrapper.unmount()
  }
})

function mountForm(load, write, validate = () => true) {
  let form
  const draft = reactive({ enabled: false, count: 0, path: '', items: [] })
  const wrapper = mount({
    setup() {
      form = useAdminSettingsForm({
        draft: () => draft,
        load: async () => Object.assign(draft, await load()),
        save: (saved, reload) => saveAdminConfig(write(changedFields(draft, saved)), [reload]),
        validate,
        successMessage: '已保存',
      })
      return () => null
    },
  })
  return { wrapper, form, draft }
}

it('首次读取失败没有可提交快照，重试成功后恢复、修改和清空均按快照处理', async () => {
  const initial = { enabled: true, count: 5, path: '/docs', items: [1, 2] }
  const load = vi
    .fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(structuredClone(initial))
    .mockResolvedValue({ enabled: false, count: 0, path: '', items: [] })
  const write = vi.fn().mockResolvedValue(undefined)
  const { wrapper, form, draft } = mountForm(load, write)
  try {
    await flushPromises()
    expect(form.loadError.value).toBe('initial')
    expect(form.hasSaved.value).toBe(false)
    expect(await form.handleSave()).toBe(false)
    expect(write).not.toHaveBeenCalled()
    await form.retryLoad()
    draft.items.pop()
    form.resetToSaved()
    expect(draft).toEqual(initial)
    expect(form.dirty.value).toBe(false)
    Object.assign(draft, { enabled: false, count: 0, path: '', items: [] })
    expect(await form.handleSave()).toBe(true)
    expect(write).toHaveBeenCalledWith({ enabled: false, count: 0, path: '', items: [] })
    expect(form.dirty.value).toBe(false)
    expect(load).toHaveBeenCalledTimes(3)
  } finally {
    wrapper.unmount()
  }
})

it('校验期间阻止重复提交，写入失败保留修改，提交后刷新失败只能重试读取', async () => {
  const pending = deferred()
  const validate = vi.fn().mockReturnValueOnce(pending.promise).mockReturnValue(true)
  const load = vi
    .fn()
    .mockResolvedValueOnce({ count: 1 })
    .mockRejectedValueOnce(new Error('reload'))
    .mockResolvedValue({ count: 2 })
  const write = vi.fn().mockRejectedValueOnce(new Error('write')).mockResolvedValue(undefined)
  const { wrapper, form, draft } = mountForm(load, write, validate)
  try {
    await flushPromises()
    draft.count = 2
    const saving = form.handleSave()
    expect(await form.handleSave()).toBe(false)
    pending.resolve(true)
    expect(await saving).toBe(false)
    expect(form.dirty.value).toBe(true)
    expect(form.getSaved().count).toBe(1)
    expect(draft.count).toBe(2)
    expect(await form.handleSave()).toBe(false)
    expect(form.loadError.value).toBe('refresh')
    expect(env.toast.success).not.toHaveBeenCalled()
    expect(await form.handleSave()).toBe(false)
    await form.retryLoad()
    expect(form.loadError.value).toBeNull()
    expect(form.getSaved().count).toBe(2)
    expect(write.mock.calls).toEqual([[{ count: 2 }], [{ count: 2 }]])
    expect(load).toHaveBeenCalledTimes(3)
  } finally {
    wrapper.unmount()
  }
})

it('共享校验按整数边界、密钥保留及显式清除区分错误', () => {
  for (const value of [undefined, null, 4.5, 4, 31])
    expect(inIntegerRange(value, 5, 30)).toBe(false)
  for (const value of [5, 30]) expect(inIntegerRange(value, 5, 30)).toBe(true)
  const saved = { enabled: true, configured: true, site: 'x'.repeat(255) }
  expect(turnstileErrors(saved)).toEqual({})
  expect(turnstileErrors({ ...saved, clear: true })).toHaveProperty('turnstileSecret')
  expect(turnstileErrors({ ...saved, site: 'x'.repeat(256) })).toHaveProperty('turnstileSiteKey')
  expect(turnstileErrors({ ...saved, verify: true })).toHaveProperty('turnstileVerify')
  expect(turnstileErrors({ ...saved, verify: true, token: 'x'.repeat(2049) })).toHaveProperty(
    'turnstileVerify'
  )
})

it('缓存表单仅提交变化字段并在刷新失败后只重读', async () => {
  const load = vi
    .fn()
    .mockResolvedValueOnce({ data: { enabled: false, other: 1 } })
    .mockResolvedValue({ data: { enabled: true, other: 2 } })
  const save = vi.fn().mockRejectedValueOnce(new ConfigRefreshError(new Error('refresh')))
  let state
  const wrapper = mount({
    setup() {
      state = useAdminConfigPage(load, save, undefined, { partialForm: true })
      return () => null
    },
  })
  try {
    await flushPromises()
    state.configData.value.enabled = true
    expect(await state.saveData()).toBe(false)
    expect(state.refreshFailed.value).toBe(true)
    expect(await state.saveData()).toBe(false)
    await state.retryLoad()
    expect(save.mock.calls).toEqual([[{ enabled: true }]])
    expect(state.getSaved()).toEqual({ enabled: true, other: 2 })
    expect(state.refreshFailed.value).toBe(false)
    expect(env.toast.success).not.toHaveBeenCalled()
  } finally {
    wrapper.unmount()
  }
})

it('配置读取不使用空响应建立保存基准', async () => {
  await expect(readAdminConfig('site', async () => ({ data: null }))).rejects.toThrow(
    '设置响应格式不正确'
  )
  expect(env.store.updateConfig).not.toHaveBeenCalled()
})

it.each(['login_config', 'registration_config'])(
  '%s 仅在启用或变更密钥时验证，修改后丢弃旧验证结果',
  async (action) => {
    env.widget = { turnstileToken: ref(''), scheduleTurnstileRender: vi.fn(), cleanup: vi.fn() }
    const draft = reactive({
      enabled: true,
      site: 'saved',
      configured: true,
      savedSite: 'saved',
      savedEnabled: true,
    })
    let verification
    const wrapper = mount({
      setup() {
        verification = useSettingsTurnstile(action, () => draft)
        return () => null
      },
    })
    try {
      expect(verification.isTurnstileVerificationRequired.value).toBe(false)
      draft.site = 'edited'
      await flushPromises()
      expect(verification.errors.value).toHaveProperty('turnstileVerify')
      env.widget.turnstileToken.value = 'proof'
      expect(verification.errors.value).toEqual({})
      draft.secret = 'edited'
      await flushPromises()
      expect(verification.verificationToken.value).toBe('')
      expect(verification.errors.value).toHaveProperty('turnstileVerify')
      draft.enabled = false
      await flushPromises()
      expect(verification.verificationToken.value).toBeUndefined()
    } finally {
      wrapper.unmount()
    }
  }
)
