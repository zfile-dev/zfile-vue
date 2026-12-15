import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createRequire } from 'node:module'
import SsoLoginPolicy from '~/pages/admin/sso/components/SsoLoginPolicy.vue'
import useEdition from '~/composables/useEdition'
import LoginPolicyField from '~/components/admin/user/LoginPolicyField.vue'
import { loginOptionsReq } from '~/api/admin/admin-sso'

vi.mock('~/composables/useEdition', () => ({ default: vi.fn() }))
vi.mock('~/api/admin/admin-sso', () => ({ loginOptionsReq: vi.fn() }))

const { ElTreeSelect, ElRadio, ElRadioGroup } = createRequire(import.meta.url)('element-plus')
let wrapper

async function render(policy, source = false) {
  loginOptionsReq.mockResolvedValue({
    data: [
      { id: 25, name: '企业微信', enabled: true },
      { id: 26, name: '钉钉', enabled: true },
    ],
  })
  wrapper = mount(LoginPolicyField, {
    attachTo: document.body,
    props: {
      source,
      sourceId: source ? 25 : undefined,
      modelValue: policy,
      'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
    },
    global: { components: { ElTreeSelect, ElRadio, ElRadioGroup } },
  })
  await wrapper.get('.el-select__wrapper').trigger('click')
  await flushPromises()
}

afterEach(() => wrapper?.unmount())

async function choose(text) {
  const label = Array.from(
    document.querySelectorAll(
      '.zf-login-policy-options .el-tree-node__label, .zf-login-policy-options .el-radio__label, .zf-login-policy-options .el-select-dropdown__item'
    )
  ).find((item) => item.textContent.trim() === text)
  expect(label).toBeDefined()
  label.click()
  await flushPromises()
}

it('选择单点登录分组后只保留具体应用，切回跟随系统时清空标签', async () => {
  await render('inherit')
  await choose('自定义')
  await choose('单点登录')
  expect(wrapper.props('modelValue')).toBe('sso:25,sso:26')
  expect(wrapper.findAll('.el-tag__content').map((tag) => tag.text())).toEqual(['企业微信', '钉钉'])
  await choose('跟随系统设置')
  expect(wrapper.props('modelValue')).toBe('inherit')
  expect(wrapper.findAll('.el-tag')).toHaveLength(0)
})

it('多选时保留每个登录方式的标签', async () => {
  await render('password,email,passkey,sso:25,sso:26')
  expect(wrapper.findAll('.el-tag__content').map((tag) => tag.text())).toEqual([
    '密码登录',
    '邮箱验证码',
    'Passkey',
    '企业微信',
    '钉钉',
  ])
})

it('来源模板只能追加其他方式，当前应用不重复显示', async () => {
  await render('current', true)
  await choose('Passkey')
  expect(wrapper.props('modelValue')).toBe('current,passkey')
  expect(document.querySelector('.zf-login-policy-options').textContent).not.toContain('企业微信')
  await choose('当前单点登录应用')
  expect(wrapper.props('modelValue')).toBe('current,passkey')
})

it('取消最后一个自定义选项时保持空选择，不能自动改为允许所有方式', async () => {
  await render('password')
  await choose('密码登录')
  expect(wrapper.props('modelValue')).toBe('')
  expect(wrapper.text()).toContain('请至少选择一种登录方式')
})

it.each([
  ['WEWORK', true, 'JIT_CREATE', true, true],
  ['DINGTALK', true, 'REJECT', true, false],
  ['WEWORK', false, 'JIT_CREATE', false, true],
  ['OIDC', true, 'JIT_CREATE', false, true],
  ['OAUTH2', true, 'BIND_ONLY', false, false],
])(
  '新用户默认登录方式的提示按协议 %s、Max 授权 %s 和未绑定策略 %s 显示',
  (protocolType, max, unboundPolicy, sync, jit) => {
    useEdition.mockReturnValue({ maxAuthorized: { value: max } })
    wrapper = mount(SsoLoginPolicy, {
      props: { item: { id: 25, protocolType, unboundPolicy } },
      global: { stubs: { LoginPolicyField: true } },
    })
    expect(wrapper.text().includes('同步')).toBe(sync)
    expect(wrapper.text().includes('首次登录建号')).toBe(jit)
  }
)
