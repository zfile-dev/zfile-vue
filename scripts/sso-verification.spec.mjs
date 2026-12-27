import { createRequire } from 'node:module'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import Sso from '~/pages/sso.vue'
import {
  confirmSsoBindingReq,
  exchangeSsoLoginCodeReq,
  verifySsoSecondFactorReq,
} from '~/api/home/login'
import { loginVerifyModeReq } from '~/api/home/user'
import { setToken } from '~/utils/auth'

vi.mock('~/api/home/login', () => ({
  confirmSsoBindingReq: vi.fn(),
  exchangeSsoLoginCodeReq: vi.fn(),
  verifySsoSecondFactorReq: vi.fn(),
}))
vi.mock('~/api/home/user', () => ({ loginVerifyModeReq: vi.fn() }))
vi.mock('~/composables/useInputAutofocus', () => ({ useInputAutofocus: () => vi.fn() }))
vi.mock('~/composables/auth/useTurnstile', () => ({
  default: () => ({ turnstileToken: ref(''), cleanup: vi.fn() }),
}))
vi.mock('~/utils/auth', () => ({ setToken: vi.fn() }))
vi.mock('~/utils/login-redirect', () => ({ consumeGuestLoginRedirect: () => '/files' }))
vi.mock('~/utils/webauthn', () => ({ getWebAuthnEnvironmentStatus: () => ({ available: false }) }))

const { ElInputOtp, ElButton, ElForm, ElFormItem, ElInput, ElIcon } = createRequire(
  import.meta.url
)('element-plus')
const router = { replace: vi.fn() }
const toast = { success: vi.fn(), error: vi.fn() }
const codeError = { response: { data: { code: '43010', msg: '双因素认证验证失败' } } }
const success = { data: { action: 'LOGIN_SUCCESS', loginResult: { token: 'sample' } } }
let page

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('useToast', () => toast)
  vi.stubGlobal('useRouter', () => router)
  window.history.replaceState({}, '', '/sso?code=sample')
})

afterEach(() => {
  page?.unmount()
  window.history.replaceState({}, '', '/')
})

async function openPage(action = 'SECOND_FACTOR_REQUIRED') {
  exchangeSsoLoginCodeReq.mockResolvedValueOnce({
    data: { action, secondFactorToken: 'sample', bindingToken: 'sample' },
  })
  page = mount(Sso, {
    attachTo: document.body,
    global: {
      components: { ElInputOtp, ElButton, ElForm, ElFormItem, ElInput, ElIcon },
      stubs: { ZIllustration: true, ImageSourceIcon: true, 'i-heroicons-finger-print': true },
    },
  })
  await flushPromises()
}

const inputs = () => page.findAll('input[inputmode="numeric"]')
const submit = async () => {
  await page.get('form').trigger('submit')
  await flushPromises()
}

it('SSO 在原页输满六位后仅验证一次，输错可直接重试，通过后才登录', async () => {
  const pending = Promise.withResolvers()
  verifySsoSecondFactorReq.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(success)
  await openPage()
  expect(page.find('[role="dialog"]').exists()).toBe(false)
  expect(page.text()).toContain('请输入验证器中的 6 位动态码。')
  expect(page.text()).not.toContain('输满 6 位自动验证')
  expect(page.get('[role="status"]').text()).toBe('')
  expect(inputs()).toHaveLength(6)
  expect(document.activeElement).toBe(inputs()[0].element)
  await inputs()[0].setValue('00123')
  expect(verifySsoSecondFactorReq).not.toHaveBeenCalled()
  await inputs()[5].setValue('4')
  expect(verifySsoSecondFactorReq).toHaveBeenCalledWith({
    secondFactorToken: 'sample',
    code: '001234',
  })
  expect(page.get('[role="status"]').text()).toContain('正在验证动态码')
  expect(inputs().every((input) => input.element.disabled)).toBe(true)
  expect(page.get('button').element.disabled).toBe(true)
  page.getComponent(ElInputOtp).vm.$emit('finish', '001234')
  expect(verifySsoSecondFactorReq).toHaveBeenCalledTimes(1)
  pending.reject(codeError)
  await flushPromises()
  expect(setToken).not.toHaveBeenCalled()
  expect(page.text()).toContain('动态码有误，请重新输入。')
  expect(document.activeElement).toBe(inputs()[0].element)
  expect(inputs().every((input) => !input.element.value)).toBe(true)
  await inputs()[0].setValue('654321')
  await flushPromises()
  expect(verifySsoSecondFactorReq).toHaveBeenCalledTimes(2)
  expect(setToken).toHaveBeenCalledOnce()
  expect(router.replace).toHaveBeenCalledWith('/files')
  expect(toast.error).not.toHaveBeenCalled()
})

it.each(['42015', '42023'])('SSO 失败 %s 停止输入并保留服务端原因', async (code) => {
  verifySsoSecondFactorReq.mockRejectedValueOnce({
    response: { data: { code, msg: '该方式已不可用' } },
  })
  await openPage()
  await inputs()[0].setValue('654321')
  await flushPromises()
  expect(inputs()).toHaveLength(0)
  expect(page.text()).toContain('该方式已不可用')
  await page.get('button').trigger('click')
  expect(router.replace).toHaveBeenCalledWith('/login')
})

it('首次绑定手动提交，动态码错误只清空六格，输入后移除错误，密码错误不误报为动态码错误', async () => {
  loginVerifyModeReq.mockResolvedValue({ data: { requireTwoFactor: true } })
  confirmSsoBindingReq
    .mockRejectedValueOnce(codeError)
    .mockRejectedValueOnce({ data: { code: '43001', msg: '账号或密码错误' } })
    .mockResolvedValueOnce(success)
  await openPage('BIND_REQUIRED')
  await page.get('input[autocomplete="username"]').setValue('demo')
  const password = page.get('input[autocomplete="current-password"]')
  await password.setValue('sample')
  await inputs()[0].setValue('12345')
  await submit()
  expect(confirmSsoBindingReq).not.toHaveBeenCalled()
  await inputs()[5].setValue('6')
  expect(confirmSsoBindingReq).not.toHaveBeenCalled()
  await submit()
  expect(confirmSsoBindingReq).toHaveBeenCalledTimes(1)
  expect(page.get('[role="alert"]').text()).toBe('动态码有误，请重新输入。')
  expect(password.element.value).toBe('sample')
  expect(inputs().every((field) => !field.element.value)).toBe(true)
  expect(document.activeElement).toBe(inputs()[0].element)
  expect(toast.error).not.toHaveBeenCalled()
  await inputs()[0].setValue('6')
  expect(page.find('[role="alert"]').exists()).toBe(false)
  await inputs()[1].setValue('54321')
  await submit()
  expect(toast.error).toHaveBeenCalledWith('账号或密码错误')
  expect(page.find('[role="alert"]').exists()).toBe(false)
  await submit()
  expect(router.replace).toHaveBeenCalledWith('/files')
})

it('验证方式未要求动态码时，提交后服务端的动态码要求仍可继续完成', async () => {
  loginVerifyModeReq.mockResolvedValue({ data: { requireTwoFactor: false } })
  confirmSsoBindingReq.mockRejectedValueOnce(codeError).mockResolvedValueOnce(success)
  await openPage('BIND_REQUIRED')
  await page.get('input[autocomplete="username"]').setValue('demo')
  await page.get('input[autocomplete="current-password"]').setValue('sample')
  expect(inputs()).toHaveLength(0)
  await submit()
  expect(inputs()).toHaveLength(6)
  expect(page.get('[role="alert"]').text()).toBe('请输入验证器中的 6 位动态码。')
  await inputs()[0].setValue('001234')
  await submit()
  expect(confirmSsoBindingReq).toHaveBeenCalledTimes(2)
  expect(router.replace).toHaveBeenCalledWith('/files')
})
