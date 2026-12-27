import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ElButton } from 'element-plus'
import AccountEmailRow from '~/pages/admin/my-account/components/AccountEmailRow.vue'
import { getEmailLoginConfigReq, getCurrentUserEmailReq, unbindEmailReq } from '~/api/home/user'
import MessageBox from '~/components/messageBox/messageBox'

vi.mock('~/api/home/user', () => ({
  getEmailLoginConfigReq: vi.fn(),
  getCurrentUserEmailReq: vi.fn(),
  unbindEmailReq: vi.fn(),
}))
vi.mock('~/components/messageBox/messageBox', () => ({
  default: { prompt: vi.fn(), confirm: vi.fn() },
}))
vi.mock('~/components/user/EmailManagementDialog.vue', () => ({
  default: { template: '<div />', emits: ['change'], methods: { openDialog() {} } },
}))

let wrapper
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('useToast', () => ({ success: vi.fn() }))
  getEmailLoginConfigReq.mockResolvedValue({ data: true })
})
afterEach(() => wrapper?.unmount())

async function render() {
  wrapper = mount(AccountEmailRow, {
    props: { entry: 'login', allowed: true },
    global: {
      components: { ElButton },
      stubs: {
        RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        ZStatusBadge: { template: '<span><slot /></span>' },
        'i-heroicons-envelope': true,
        'i-heroicons-chevron-right': true,
      },
    },
  })
  await flushPromises()
}

it('未开启时只引导到邮件设置，不读取个人邮箱', async () => {
  getEmailLoginConfigReq.mockResolvedValue({ data: false })
  await render()
  expect(getEmailLoginConfigReq).toHaveBeenCalledWith('login')
  expect(getCurrentUserEmailReq).not.toHaveBeenCalled()
  expect(wrapper.text()).toContain('站点未启用')
  expect(wrapper.get('a').attributes('href')).toBe('/admin/mail-setting#mail-email-login')
  expect(wrapper.find('button').exists()).toBe(false)
})

it('绑定成功后刷新状态，解绑需要验证密码并提交正在展示的邮箱', async () => {
  const email = 'account@example.com'
  getCurrentUserEmailReq
    .mockResolvedValueOnce({ data: {} })
    .mockResolvedValueOnce({ data: { email, emailVerified: true, hasPassword: true } })
    .mockResolvedValue({ data: {} })
  await render()
  expect(wrapper.text()).toContain('绑定邮箱')
  wrapper.getComponent({ ref: 'dialog' }).vm.$emit('change')
  await flushPromises()
  expect(wrapper.text()).toContain('已绑定')
  expect(wrapper.text()).toContain('a***@example.com')
  expect(wrapper.text()).not.toContain(email)
  const remove = wrapper.findAll('button').find((item) => item.text() === '解绑')
  MessageBox.prompt.mockRejectedValueOnce('cancel').mockResolvedValueOnce({ value: 'fixture' })
  await remove.trigger('click')
  await flushPromises()
  expect(unbindEmailReq).not.toHaveBeenCalled()
  await remove.trigger('click')
  await flushPromises()
  expect(unbindEmailReq).toHaveBeenCalledWith({ email, currentPassword: 'fixture' })
  expect(wrapper.text()).toContain('未绑定')
})

it('待验证的 SSO 地址不显示为已绑定，也不能直接解绑', async () => {
  getCurrentUserEmailReq.mockResolvedValue({ data: { pendingEmail: 'pending@example.com' } })
  await render()
  expect(wrapper.text()).toContain('待验证')
  expect(wrapper.text()).toContain('验证邮箱')
  expect(wrapper.text()).not.toContain('解绑')
})
