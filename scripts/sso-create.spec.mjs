import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createRequire } from 'node:module'
import SsoCreateDialog from '~/pages/admin/sso/components/SsoCreateDialog.vue'
import { checkProviderDuplicateReq } from '~/api/admin/admin-sso'

vi.mock('~/api/admin/admin-sso', () => ({ checkProviderDuplicateReq: vi.fn() }))
vi.mock('~/utils', () => ({
  concatPath: (...parts) => parts.join('/'),
  stripTrailingSlash: (s) => s.replace(/\/$/, ''),
}))
vi.mock('~/composables/useEdition', () => ({
  default: () => ({ maxAuthorized: { value: true } }),
}))
vi.mock('~/composables/useInputAutofocus', () => ({ useInputAutofocus: () => vi.fn() }))

// Node 直载 ESM 时无法正确解析 async-validator 的默认导出，使用组件库的 CommonJS 入口。
const { ElForm, ElFormItem, ElInput, ElButton, ElCollapse, ElCollapseItem } = createRequire(
  import.meta.url
)('element-plus')
let wrapper
beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  vi.stubGlobal('useToast', () => ({ error: vi.fn() }))
  checkProviderDuplicateReq.mockResolvedValue({ data: false })
  wrapper = mount(SsoCreateDialog, {
    attachTo: document.body,
    props: { modelValue: true, provider: 'dingtalk', serverAddress: 'https://example.org' },
    global: {
      components: { ElForm, ElFormItem, ElButton, ElInput, ElCollapse, ElCollapseItem },
      stubs: {
        ZDialog: { template: '<section><slot/><slot name="footer" :close="() => {}"/></section>' },
        SsoCallbackBox: { inheritAttrs: false, template: '<div />' },
        SsoPolicyField: true,
        LoginPolicyField: true,
        ImageSourceIcon: true,
        'i-lucide-shuffle': true,
        'i-lucide-sliders-horizontal': true,
      },
    },
  })
  await flushPromises()
})
afterEach(() => {
  wrapper.unmount()
  delete HTMLElement.prototype.scrollIntoView
})

const field = (prop) =>
  wrapper
    .findAllComponents(ElFormItem)
    .find((item) => item.props('prop') === prop)
    .get('input')
const fillCredentials = async () => {
  await field('clientId').setValue('demo')
  await field('clientSecret').setValue('example')
}
it.each([
  ['submit', false],
  ['test', true],
])('新增时提交手动修改的字段和创建意图 %s', async (button, test) => {
  await fillCredentials()
  await field('usernameField').setValue('mobile')
  await wrapper.get('[data-testid="sso-create-' + button + '"]').trigger('click')
  await flushPromises()
  expect(wrapper.emitted('create')).toEqual([
    [
      expect.objectContaining({
        id: null,
        protocolType: 'DINGTALK',
        defaultLoginPolicy: 'inherit',
        usernameField: 'mobile',
        displayNameField: 'nick',
        emailField: 'email',
        subjectField: '',
      }),
      test,
    ],
  ])
})
it('映射为空时阻止提交并展开对应分组', async () => {
  await fillCredentials()
  await wrapper.get('.el-collapse-item__header').trigger('click')
  await field('displayNameField').setValue('')
  await flushPromises()
  expect(wrapper.getComponent(ElForm).props('model').displayNameField).toBe('')
  await wrapper.get('.el-collapse-item__header').trigger('click')
  expect(wrapper.getComponent(ElCollapse).props('modelValue')).toEqual([])
  await wrapper.get('[data-testid="sso-create-test"]').trigger('click')
  await flushPromises()
  expect(wrapper.emitted('create')).toBeUndefined()
  expect(wrapper.getComponent(ElCollapse).props('modelValue')).toContain('mapping')
  await vi.waitFor(() => expect(wrapper.text()).toContain('请填写昵称字段'))
})
it('更换服务商不会沿用上一次填写的字段', async () => {
  await field('usernameField').setValue('mobile')
  await wrapper.setProps({ provider: 'github' })
  expect(field('usernameField').element.value).toBe('login')
  expect(field('subjectField').element.value).toBe('id')
  expect(wrapper.getComponent(ElCollapse).props('modelValue')).toEqual([])
})
