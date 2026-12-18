import { expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SsoMappingFields from '~/pages/admin/sso/components/SsoMappingFields.vue'

const setup = (protocolType, usernameField) =>
  mount(SsoMappingFields, {
    props: {
      modelValue: { protocolType, usernameField, displayNameField: 'name', emailField: 'email' },
    },
    global: {
      stubs: {
        ElFormItem: {
          props: ['label'],
          template: '<section :aria-label="label"><slot /></section>',
        },
        ElInput: { props: ['modelValue'], template: '<input :value="modelValue" />' },
      },
    },
  })

it('钉钉将账号识别和手机号取值的权限分别标在对应字段下', () => {
  const wrapper = setup('DINGTALK', 'mobile')
  try {
    const identity = wrapper.get('[aria-label="账号唯一 ID"]')
    const username = wrapper.get('[aria-label="登录用户名"]')
    expect(identity.get('input').element.value).toBe('unionId')
    expect(identity.text()).toContain('Contact.User.Read')
    expect(username.get('input').element.value).toBe('mobile')
    expect(username.text()).toContain('Contact.User.mobile')
    expect(wrapper.text()).not.toContain('fieldMobile')
  } finally {
    wrapper.unmount()
  }
})

it.each(['WEWORK', 'OAUTH2', 'OIDC'])('%s 映射手机号不提示钉钉个人权限', (protocol) => {
  const wrapper = setup(protocol, 'mobile')
  try {
    expect(wrapper.text()).not.toContain('Contact.User.')
  } finally {
    wrapper.unmount()
  }
})
