import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ElInputOtp } from 'element-plus'
import AuthSecondFactorDialog from '~/components/auth/AuthSecondFactorDialog.vue'

vi.mock('~/modules/router', () => ({ router: {} }))
vi.mock('~/utils/models/window', () => ({ isMobile: { value: false } }))
vi.mock('~/components/common/dialog/dialogFullscreenMemory', () => ({
  useDialogFullscreen: () => ({ value: false }),
}))

let wrapper
afterEach(() => wrapper?.unmount())

async function openDialog() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
  wrapper = mount(AuthSecondFactorDialog, {
    attachTo: document.body,
    props: { modelValue: true, busy: false, error: '' },
    global: { components: { ElInputOtp }, directives: { loading: {} } },
  })
  await flushPromises()
  return wrapper.findAll('input')
}

const closeButton = () => wrapper.find('button[aria-label="关闭弹窗"]')

it('动态码输满后锁定输入，验证失败恢复关闭按钮并聚焦首格，重试隐藏上次错误', async () => {
  const inputs = await openDialog()
  expect(inputs).toHaveLength(6)
  expect(closeButton().exists()).toBe(true)
  expect(wrapper.get('h2').text()).toBe('双因素认证')
  expect(wrapper.get('[role="status"]').text()).toBe('请输入验证器中的 6 位动态码。')
  await inputs[0].setValue('12345')
  expect(wrapper.emitted('verify')).toBeUndefined()
  await inputs[5].setValue('6')
  expect(wrapper.emitted('verify')).toEqual([['123456']])

  await wrapper.setProps({ busy: true, feedback: 'verifying' })
  expect(wrapper.get('[role="status"]').text()).toBe('正在验证动态码…')
  expect(closeButton().exists()).toBe(false)
  expect(inputs.every((input) => input.element.disabled)).toBe(true)
  expect(inputs.map((input) => input.element.value).join('')).toBe('123456')
  wrapper.getComponent(ElInputOtp).vm.$emit('finish', '123456')
  expect(wrapper.emitted('verify')).toHaveLength(1)

  await wrapper.setProps({ busy: false, feedback: undefined, error: '动态码有误，请重新输入。' })
  await flushPromises()
  const alert = wrapper.get('[role="alert"]')
  expect(alert.text()).toBe('动态码有误，请重新输入。')
  expect(wrapper.get('[role="group"]').attributes('aria-describedby')).toBe(alert.attributes('id'))
  expect(closeButton().exists()).toBe(true)
  expect(inputs.every((input) => !input.element.disabled && !input.element.value)).toBe(true)
  expect(document.activeElement).toBe(inputs[0].element)

  await inputs[0].setValue('654321')
  await wrapper.setProps({ busy: true, feedback: 'verifying' })
  expect(wrapper.emitted('verify')).toEqual([['123456'], ['654321']])
  expect(wrapper.find('[role="alert"]').exists()).toBe(false)
  await wrapper.setProps({ feedback: 'verified' })
  expect(wrapper.get('[role="status"]').text()).toBe('验证通过')
})

it('登录弹窗仅传入 busy 时沿用原提示并阻止关闭，解除锁定后可以关闭', async () => {
  await openDialog()
  await wrapper.setProps({ busy: true })
  expect(wrapper.text()).toContain('请输入验证器中的 6 位动态码。')
  await closeButton().trigger('click')
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  await wrapper.setProps({ busy: false })
  await closeButton().trigger('click')
  expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
})
