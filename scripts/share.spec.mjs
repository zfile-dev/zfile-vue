import { it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import AdminSharePermissionCell from '~/pages/admin/share-link/components/AdminSharePermissionCell.vue'
import { useCreateShareDialog } from '~/composables/share/useCreateShareDialog'
import { createBrowseOnlySharePermission } from '~/utils/share-permission'
import {
  updateAdminShareIgnoreFolderPasswordReq as ignore,
  updateAdminSharePermissionReq as permissions,
} from '~/api/admin/admin-share'
import { createShareLinkReq } from '~/api/home/share'
import MessageBox from '~/components/messageBox/messageBox'

const store = vi.hoisted(() => ({
  permission: { createShareLink: true, ignoreFolderPassword: false, customShareKey: false },
  userPermission: { preview: true, download: false, batchDownload: false, packageDownload: false },
  globalConfig: { shareExpireOptions: [-1, 60], shareExpireDefault: 60 },
}))
vi.mock('~/api/admin/admin-share', () => ({
  updateAdminShareIgnoreFolderPasswordReq: vi.fn(),
  updateAdminSharePermissionReq: vi.fn(),
}))
vi.mock('~/components/messageBox/messageBox', () => ({ default: { confirm: vi.fn() } }))
vi.mock('~/stores/storage-config', () => ({ default: () => store }))
vi.mock('~/api/home/share', () => ({ createShareLinkReq: vi.fn() }))
vi.mock('~/composables/useQrCodeBackground', () => ({
  default: () => ({ backgroundImage: ref(''), hasBackground: ref(false) }),
}))
vi.mock('~/utils/qrCodeStyleRenderer', () => ({ buildAllQrCodeStyles: async () => [] }))
vi.mock('~/utils', () => ({ formatLocalDateTime: (date) => date.toISOString() }))

const toast = { success: vi.fn(), info: vi.fn(), warning: vi.fn() }
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('useToast', () => toast)
  MessageBox.confirm.mockResolvedValue(undefined)
})

function mountCell() {
  const errors = vi.fn()
  const row = {
    shareKey: 'team',
    shareEntries: [{ name: '协作说明.pdf', type: 'FILE' }],
    permission: createBrowseOnlySharePermission(),
    ignoreFolderPassword: false,
  }
  const wrapper = mount(AdminSharePermissionCell, {
    props: { row },
    global: {
      config: { errorHandler: errors },
      stubs: {
        ElPopover: {
          template:
            '<div><button id="open" @click="$emit(\'update:visible\',true)">open</button><slot /></div>',
        },
        ElSwitch: {
          props: ['modelValue'],
          template:
            '<input type="checkbox" :checked="modelValue" @change="$emit(\'update:modelValue\',$event.target.checked)" />',
        },
        ElButton: { template: '<button><slot/></button>' },
        IHeroiconsLockClosed20Solid: true,
      },
    },
  })
  const save = async () => {
    await wrapper
      .findAll('button')
      .find((b) => b.text() === '保存')
      .trigger('click')
    await flushPromises()
  }
  return { wrapper, errors, row, save }
}
it('权限弹层同时展示文件名和对应的分享码', async () => {
  const { wrapper } = mountCell()
  try {
    await wrapper.get('#open').trigger('click')
    expect(wrapper.text()).toContain('协作说明.pdf')
    expect(wrapper.text()).toContain('分享码 team')
  } finally {
    wrapper.unmount()
  }
})

it('取消确认不提交，允许批量下载时联动下载，关闭下载时同时清空从属权限', async () => {
  const { wrapper, save } = mountCell()
  try {
    await wrapper.get('#open').trigger('click')
    await wrapper.get('[data-share-permission="batchDownload"]').trigger('click')
    const download = wrapper.get('[data-share-permission="download"]')
    expect(download.attributes('aria-pressed')).toBe('true')
    await download.trigger('click')
    expect(wrapper.get('[data-share-permission="batchDownload"]').attributes('aria-pressed')).toBe(
      'false'
    )
    await wrapper.get('input').setValue(true)
    MessageBox.confirm.mockRejectedValueOnce(new Error('cancel'))
    await save()
    expect(MessageBox.confirm).toHaveBeenCalledOnce()
    expect(permissions).not.toHaveBeenCalled()
    expect(ignore).not.toHaveBeenCalled()
    expect(wrapper.emitted('saved')).toBeUndefined()
  } finally {
    wrapper.unmount()
  }
})
it('第一步已保存而第二步失败时刷新列表，重试只提交未保存部分', async () => {
  const { wrapper, row, save, errors } = mountCell()
  try {
    const failure = new Error('offline')
    ignore.mockRejectedValueOnce(failure).mockResolvedValueOnce(undefined)
    await wrapper.get('#open').trigger('click')
    await wrapper.get('[data-share-permission="preview"]').trigger('click')
    await wrapper.get('input').setValue(true)
    await save()
    expect(errors.mock.calls[0][0]).toBe(failure)
    expect(toast.success).not.toHaveBeenCalled()
    expect(permissions).toHaveBeenCalledWith('team', { ...row.permission, preview: true })
    expect(wrapper.emitted('saved')).toHaveLength(1)
    await wrapper.setProps({ row: { ...row, permission: { ...row.permission, preview: true } } })
    await save()
    expect(permissions).toHaveBeenCalledOnce()
    expect(ignore).toHaveBeenCalledTimes(2)
    expect(ignore).toHaveBeenLastCalledWith('team', { ignoreFolderPassword: true })
    expect(toast.success).toHaveBeenCalledOnce()
    expect(wrapper.emitted('saved')).toHaveLength(2)
  } finally {
    wrapper.unmount()
  }
})

it('创建多项分享使用实际权限、密码和默认到期时间，禁止未授权的自定义分享码与忽略密码', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-01-02T12:00:00Z'))
  let dialog
  const wrapper = mount({
    setup() {
      dialog = useCreateShareDialog()
      return () => null
    },
  })
  try {
    createShareLinkReq.mockResolvedValue({ data: { shareKey: 'result' } })
    const entries = [
      { name: 'a', type: 'FILE' },
      { name: 'b', type: 'FOLDER' },
    ]
    dialog.openDialog({ storageKey: 'local', sharePath: '/docs', shareEntries: entries })
    let submitted
    dialog.formRef.value = {
      validate: (cb) => {
        submitted = cb(true)
      },
      validateField: vi.fn(),
      clearValidate: vi.fn(),
    }
    Object.assign(dialog.shareForm.value, {
      password: 'p+1',
      shareKey: 'custom',
      ignoreFolderPassword: true,
    })
    dialog.createShare()
    await submitted
    expect(createShareLinkReq).toHaveBeenCalledWith({
      storageKey: 'local',
      sharePath: '/docs',
      shareEntries: entries,
      shareType: 'MULTIPLE',
      password: 'p+1',
      expireDate: '2026-01-02 21:00:00',
      shareKey: null,
      ignoreFolderPassword: false,
      permission: { preview: true, download: false, batchDownload: false, packageDownload: false },
    })
    dialog.shareForm.value.permission.download = true
    dialog.shareFiles.value[0].name = 'changed'
    expect(dialog.shareResult.value.shareEntries[0].name).toBe('a')
    expect(dialog.shareResult.value.permission.download).toBe(false)
    expect(dialog.shareResult.value.shareUrlWithPassword).toContain('/share/result?pwd=p%2B1')
  } finally {
    vi.useRealTimers()
    wrapper.unmount()
  }
})
