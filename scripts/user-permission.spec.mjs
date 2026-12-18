import { afterEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { h, ref } from 'vue'
import UserBatchPermissionDialog from '~/components/admin/user/UserBatchPermissionDialog.vue'
import UserSsoBadges from '~/components/admin/user/UserSsoBadges.vue'
import ElTablePlus from '~/components/table/ElTablePlus.vue'

vi.mock('~/composables/useTableLayout', () => ({
  useTableLayout: () => ({ showTable: ref(false) }),
}))
vi.mock('~/api/admin/admin-permission', () => ({
  getPermissionSimpleGroupedListReq: async () => ({ data: [] }),
}))
vi.mock('~/api/admin/admin-storage', () => ({
  loadStorageListReq: async () => ({ data: [{ id: 2, name: '项目资料库', enable: true }] }),
}))
vi.mock('~/components/common/dialog/ZDialog.vue', () => ({
  default: {
    props: ['modelValue'],
    template: '<div v-if="modelValue"><slot/><slot name="footer" :close="()=>{}"/></div>',
  },
}))
vi.mock('~/components/admin/permission/PermissionSelector.vue', () => ({
  default: { template: "<button @click=\"$emit('update:modelValue',['download'])\">下载</button>" },
}))
vi.mock('~/components/admin/shared/AdminStorageLabel.vue', () => ({
  default: { template: '<span/>' },
}))
vi.mock('~/components/admin/shared/AdminStorageTypeIcon.vue', () => ({
  default: { template: '<span/>' },
}))

afterEach(() => vi.unstubAllGlobals())

it('卡片全选跳过管理员，清空后不保留上一次的选中名单', async () => {
  const wrapper = mount(ElTablePlus, {
    props: { data: [{ id: 1 }, { id: 8 }, { id: 9 }], selectionKey: 'id' },
    slots: { default: () => h('div', { type: 'selection', selectable: (row) => row.id > 2 }) },
  })
  try {
    const checkboxes = wrapper.findAll('input[type=checkbox]')
    expect(checkboxes[1].element.disabled).toBe(true)
    await checkboxes[0].setValue(true)
    expect(wrapper.vm.getSelectionRows().map((r) => r.id)).toEqual([8, 9])
    expect(checkboxes[0].element.checked).toBe(true)
    await wrapper.setProps({ data: [{ id: 11 }] })
    expect(wrapper.vm.getSelectionRows()).toEqual([])
    expect(wrapper.emitted('selection-change').at(-1)).toEqual([[]])
  } finally {
    wrapper.unmount()
  }
})

it('按配置名称展示绑定，缺少图标时保留名称和停用状态，多余绑定可展开', () => {
  const wrapper = mount(UserSsoBadges, {
    props: {
      providers: [
        { provider: 'work', name: '企业微信 · 研发', enabled: true },
        { provider: 'old', name: '原登录入口', enabled: false },
        { provider: 'extra', name: '钉钉', enabled: true },
      ],
      icons: new Map([['work', 'work.svg']]),
    },
    global: {
      stubs: {
        ImageSourceIcon: { props: ['icon'], template: '<img :src="icon">' },
        ElPopover: { template: '<div><slot name="reference"/><slot/></div>' },
        IHeroiconsLink: true,
      },
    },
  })
  try {
    expect(wrapper.get('img').attributes('src')).toBe('work.svg')
    expect(wrapper.text()).toContain('企业微信 · 研发')
    expect(wrapper.text()).toContain('原登录入口（已停用）')
    expect(wrapper.get('button').text()).toBe('+1')
    expect(wrapper.text()).toContain('钉钉')
  } finally {
    wrapper.unmount()
  }
})

it('批量授权锁定打开时的用户，移除模式重置权限和开放选项，失败时保留草稿可重试', async () => {
  vi.stubGlobal('useToast', () => ({ success: vi.fn() }))
  const submit = vi
    .fn()
    .mockRejectedValueOnce(new Error('未能保存'))
    .mockResolvedValueOnce(undefined)
  const wrapper = mount(UserBatchPermissionDialog, {
    props: { submit },
    global: {
      stubs: {
        ElButton: { template: '<button><slot/></button>' },
        ElSkeleton: true,
        ElPopover: true,
        ElOption: true,
        ElSelect: {
          template: '<button @click="$emit(\'update:modelValue\',[2])">选择存储源</button>',
        },
        ElCheckbox: {
          template: '<button @click="$emit(\'update:modelValue\',true)"><slot/></button>',
        },
        ZFilterSegment: {
          template: "<button @click=\"$emit('update:modelValue','REMOVE')\">移除</button>",
        },
      },
    },
  })
  const button = (text) => wrapper.findAll('button').find((b) => b.text() === text)
  try {
    const input = [{ userId: 23, name: '林夏', username: 'lin' }]
    wrapper.vm.open(input)
    input[0].userId = 99
    await flushPromises()
    await button('选择存储源').trigger('click')
    await button('下载').trigger('click')
    await button('同时开放所选存储源').trigger('click')
    await button('移除').trigger('click')
    expect(button('保存权限').element.disabled).toBe(true)
    await button('下载').trigger('click')
    await button('保存权限').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role=alert]').text()).toBeTruthy()
    expect(wrapper.emitted('saved')).toBeUndefined()
    await button('保存权限').trigger('click')
    await flushPromises()
    expect(submit).toHaveBeenLastCalledWith({
      userIds: [23],
      storageIds: [2],
      operation: 'REMOVE',
      permissions: ['download'],
      enableAccess: false,
    })
    expect(wrapper.emitted('saved')).toHaveLength(1)
  } finally {
    wrapper.unmount()
  }
})
