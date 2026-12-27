import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ElButton, ElForm, ElFormItem, ElInputOtp } from 'element-plus'
import TwoFAManager from '~/components/user/TwoFAManager.vue'
import { get2FAStatusReq, setup2FAReq, verify2FAReq } from '~/api/home/user-2fa'

vi.mock('~/api/home/user-2fa', () => ({
  get2FAStatusReq: vi.fn(),
  setup2FAReq: vi.fn(),
  verify2FAReq: vi.fn(),
}))
vi.mock('~/components/messageBox/messageBox', () => ({ default: {} }))
vi.mock('~/components/common/QrCodePreview.vue', () => ({ default: { template: '<div />' } }))
vi.mock('~/utils/qrCodeStyleRenderer', () => ({
  loadQrCodeRenderers: async () => ({ encodeData: () => ({}), rendererRect: () => '<svg/>' }),
}))

let wrapper
const toast = { success: vi.fn(), error: vi.fn() }
const button = (label) => wrapper.findAll('button').find((b) => b.text() === label)
const fields = () => wrapper.findAll('input[inputmode="numeric"]')

beforeEach(async () => {
  vi.clearAllMocks()
  vi.stubGlobal('useToast', () => toast)
  get2FAStatusReq.mockResolvedValue({ data: { configured: false, enabled: false } })
  setup2FAReq.mockResolvedValue({ data: { secret: 'sample', qrcode: 'demo' } })
  wrapper = mount(TwoFAManager, {
    attachTo: document.body,
    global: {
      components: { ElButton, ElForm, ElFormItem, ElInputOtp },
      stubs: {
        ZEmptyState: { template: '<div><slot/></div>' },
        ZStatusBadge: true,
        ZCopyButton: true,
        'i-heroicons-shield-check': true,
      },
    },
  })
  await flushPromises()
  await button('立即配置').trigger('click')
  await flushPromises()
})
afterEach(() => wrapper?.unmount())

it('验证器需要手动确认，失败后显示行内提示，重试成功后清空并退出配置', async () => {
  const pending = Promise.withResolvers()
  verify2FAReq.mockReturnValueOnce(pending.promise).mockResolvedValueOnce({})
  expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  expect(wrapper.vm.verification.title).toBe('绑定验证器')
  expect(button('收起')).toBeUndefined()
  expect(fields()).toHaveLength(6)
  expect(button('验证并绑定').element.disabled).toBe(true)
  await fields()[0].setValue('123456')
  expect(verify2FAReq).not.toHaveBeenCalled()
  const form = wrapper.get('form')
  await form.trigger('submit')
  await form.trigger('submit')
  expect(verify2FAReq).toHaveBeenCalledTimes(1)
  expect(verify2FAReq).toHaveBeenCalledWith({ secret: 'sample', code: '123456' })
  expect(fields().every((field) => field.element.disabled)).toBe(true)
  pending.reject({ response: { data: { code: 43010 } } })
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toBe('动态码有误，请重新输入。')
  expect(toast.error).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(fields()[0].element)
  expect(fields().every((field) => !field.element.value)).toBe(true)
  await fields()[0].setValue('1')
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  await fields()[1].setValue('54321')
  await form.trigger('submit')
  await flushPromises()
  expect(wrapper.emitted('change')).toEqual([[true]])
  expect(wrapper.vm.verification).toBeUndefined()
  expect(wrapper.find('form').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('sample')
})

it('刷新二维码时取消，迟到的结果不会重新打开表单或带回上一次的动态码', async () => {
  const pending = Promise.withResolvers()
  setup2FAReq.mockReturnValueOnce(pending.promise)
  await fields()[0].setValue('123456')
  await button('刷新二维码').trigger('click')
  await button('取消').trigger('click')
  expect(wrapper.vm.verification).toBeUndefined()
  pending.resolve({ data: { secret: 'expired', qrcode: 'demo' } })
  await flushPromises()
  expect(wrapper.find('form').exists()).toBe(false)
  await button('立即配置').trigger('click')
  await flushPromises()
  expect(wrapper.text()).not.toContain('expired')
  expect(fields().every((field) => !field.element.value)).toBe(true)
  expect(button('验证并绑定').element.disabled).toBe(true)
})
