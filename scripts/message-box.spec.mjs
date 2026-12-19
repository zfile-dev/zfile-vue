import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ElButton } from 'element-plus'
import MessageBoxConfirmDialog from '~/components/messageBox/confirm/MessageBoxConfirmDialog.vue'
import MessageBoxPromptDialog from '~/components/messageBox/prompt/MessageBoxPromptDialog.vue'

const meta = vi.hoisted(() => ({ layout: 'admin' }))
vi.mock('~/modules/router', () => ({ router: { currentRoute: { value: { meta } } } }))
vi.mock('~/utils/models/window', () => ({ isMobile: { value: false } }))

let wrapper
afterEach(() => {
  wrapper?.unmount()
  meta.layout = 'admin'
})

function open(props, component = MessageBoxConfirmDialog) {
  const onClose = vi.fn()
  wrapper = mount(component, {
    attachTo: document.body,
    props: { show: true, title: '操作提示', message: '请确认操作', onClose, ...props },
    global: { components: { ElButton }, stubs: { 'i-heroicons-x-mark': true } },
  })
  return onClose
}

const button = (text) => wrapper.findAll('button').find((item) => item.text() === text)

it.each(['info', 'success', 'warning', 'error'])('后台 %s 的图标随标题首行显示', (type) => {
  open({ type, title: '跨行的标题'.repeat(10) })
  const title = wrapper.get('h3')
  expect(title.get('svg').exists()).toBe(true)
  expect(title.text()).toBe('跨行的标题'.repeat(10))
  expect(wrapper.findAll('svg')).toHaveLength(1)
})

it('前台继续在标题上方展示图标，取消按钮保留文字样式', () => {
  meta.layout = 'file'
  open({ type: 'warning' })
  expect(wrapper.get('h3').find('svg').exists()).toBe(false)
  expect(wrapper.findAll('svg')).toHaveLength(1)
  expect(button('取消').classes()).toContain('is-text')
})

it.each([
  ['保存并离开', 'confirm'],
  ['不保存并离开', 'secondary'],
  ['继续编辑', 'cancel'],
])('后台离开确认保留「%s」的独立动作', async (label, action) => {
  const onClose = open({
    type: '',
    confirmButtonText: '保存并离开',
    secondaryButtonText: '不保存并离开',
    cancelButtonText: '继续编辑',
    distinguishCancelAndClose: true,
  })
  expect(wrapper.get('h3').find('svg').exists()).toBe(false)
  await button(label).trigger('click')
  await vi.waitFor(() => expect(onClose).toHaveBeenCalledWith(action))
})

it('危险操作默认聚焦取消，Esc 关闭时不确认', async () => {
  const onClose = open({ type: 'warning', danger: true, distinguishCancelAndClose: true })
  await vi.waitFor(() => expect(document.activeElement).toBe(button('取消').element))
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await vi.waitFor(() => expect(onClose).toHaveBeenCalledWith('pressEscape'))
})

it('输入校验失败保留草稿，修正后才能确认', async () => {
  const onClose = open(
    { danger: true, inputValidator: (v) => v === '清空全部分享' || '请准确输入确认词' },
    MessageBoxPromptDialog
  )
  const input = wrapper.get('input')
  await input.setValue('清空')
  await button('确定').trigger('click')
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toBe('请准确输入确认词')
  expect(input.element.value).toBe('清空')
  expect(onClose).not.toHaveBeenCalled()
  await input.setValue('清空全部分享')
  await input.trigger('keyup.enter')
  await vi.waitFor(() =>
    expect(onClose).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'confirm', value: '清空全部分享' })
    )
  )
})
