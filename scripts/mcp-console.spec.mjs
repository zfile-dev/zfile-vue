import { afterEach, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import ElementPlus from 'element-plus'
import { getStorageIcon } from '~/utils/storage-icon'
import McpConsole from '~/components/mcp/McpConsole.vue'
import McpGrantPicker from '~/components/mcp/McpGrantPicker.vue'
import { loadMcpWorkspaceReq } from '~/api/admin/admin-mcp'

vi.mock('~/api/admin/admin-mcp', () => ({ loadMcpWorkspaceReq: vi.fn() }))
vi.mock('~/stores/global-config', () => ({ default: () => ({ serverAddress: '/proxy/' }) }))
vi.mock('~/components/mcp/McpKeyPanel.vue', () => ({ default: { template: '<div/>' } }))
vi.mock('~/components/common/ExtensionSlot.vue', () => ({ default: { template: '<div/>' } }))
vi.mock('~/components/admin/shared/ProBadge.vue', () => ({
  default: { template: '<span>Max</span>' },
}))
vi.mock('~/utils', () => ({ copyToClipboard: vi.fn(), isMobile: { value: false } }))

enableAutoUnmount(afterEach)
const globalOptions = {
  plugins: [ElementPlus],
  stubs: {
    ILucidePower: true,
    ILucidePlus: true,
    ILucideRefreshCw: true,
    ILucideWrench: true,
    ILucideChevronDown: true,
    ILucideSearch: true,
    ILucideHistory: true,
    ILucideSlidersHorizontal: true,
    ILucideBookOpen: true,
    ILucideArrowUpRight: true,
    ILucideBot: true,
    ILucideCopy: true,
    ILucideCheck: true,
    ILucideArrowRight: true,
    ILucideFileCode2: true,
  },
}
const read = {
  name: 'zfile_file_list',
  description: '浏览文件',
  scope: 'file:read',
  scoped: true,
  operations: [],
}
const write = {
  name: 'zfile_file_upload',
  description: '上传',
  scope: 'file:write',
  scoped: true,
  operations: [],
}
const adminRead = {
  name: 'zfile_config_get',
  description: '读取配置',
  scope: 'admin:read',
  scoped: false,
  operations: [],
}
function workspace() {
  return {
    enabled: true,
    actorId: 1,
    endpointPath: '/api/mcp',
    personalAvailable: true,
    auditAvailable: false,
    users: [],
    storages: [{ id: 11, name: '项目资料', type: 'local' }],
    tools: [adminRead, read, write],
    keys: [1, 9].map((id) => ({
      id,
      userId: id,
      name: id === 1 ? '我的助手' : '用户助手',
      masked: '****',
      expiresAt: 0,
      enabled: true,
      grant: { allStorages: true, storageIds: [], tools: [read.name], operations: [] },
    })),
  }
}
async function openConsole(space) {
  loadMcpWorkspaceReq.mockResolvedValueOnce({ data: space })
  const wrapper = mount(McpConsole, { props: { admin: true }, global: globalOptions })
  await flushPromises()
  return wrapper
}
it('未启用且无密钥时引导设置，未解锁的审计入口可见但禁用', async () => {
  const wrapper = await openConsole({ ...workspace(), enabled: false, keys: [] })
  expect(wrapper.text()).toContain('MCP 服务未启用')
  expect(wrapper.find('[data-testid="mcp-create-key"]').exists()).toBe(false)
  expect(wrapper.get('[data-segment-value="audit"]').element.disabled).toBe(true)
  await wrapper.get('button.el-button').trigger('click')
  expect(wrapper.emitted('update:tab').at(-1)).toEqual(['settings'])
})
it('停用后显示历史密钥并禁止新建，从接入页返回时仅查看本人密钥', async () => {
  const wrapper = await openConsole({ ...workspace(), enabled: false })
  expect(wrapper.text()).toContain('用户助手')
  expect(wrapper.get('[data-testid="mcp-create-key"]').element.disabled).toBe(true)
  await wrapper.get('[data-segment-value="guide"]').trigger('click')
  expect(wrapper.get('dl').text()).toContain('我的密钥')
  expect(wrapper.text()).toContain('我的密钥是 <YOUR_MCP_KEY>')
  expect(wrapper.text()).not.toContain('用户助手')
  await wrapper.get('dd button').trigger('click')
  await flushPromises()
  expect(wrapper.text()).toContain('我的助手')
  expect(wrapper.text()).not.toContain('用户助手')
})
it('存储源选项和标签仅在后台展示图标，隐藏类型文字和编号', async () => {
  const grant = reactive({
    storageIds: [11, 42],
    allStorages: false,
    tools: [read.name],
    operations: [],
  })
  const space = workspace()
  const wrapper = mount(McpGrantPicker, {
    props: { space, modelValue: grant },
    global: globalOptions,
  })
  await flushPromises()
  const selector = wrapper.getComponent({ name: 'ElSelect' })
  const option = selector
    .findAllComponents({ name: 'ElOption' })
    .find((item) => item.props('value') === 11)
  const tag = selector.findAll('.el-tag').find((item) => item.text().includes('项目资料'))
  for (const item of [option, tag]) {
    expect(item.text()).toBe('项目资料')
    expect(item.get('img').attributes('src')).toBe(getStorageIcon('local'))
  }
  expect(wrapper.text()).not.toContain('42')
  await wrapper.setProps({ space: { ...space, actorId: 9 } })
  expect(option.text()).toBe('项目资料')
  expect(option.find('img').exists()).toBe(false)
  expect(selector.find('.el-tag img').exists()).toBe(false)
  expect(grant.storageIds).toEqual([11, 42])
})

it('存储源可多选，预设和工具检索受当前工具及存储源范围约束', async () => {
  const grant = reactive({ storageIds: [], allStorages: false, tools: [read.name], operations: [] })
  const wrapper = mount(McpGrantPicker, {
    props: { space: workspace(), modelValue: grant },
    global: globalOptions,
  })
  const selector = wrapper.getComponent({ name: 'ElSelect' })
  expect(selector.props('multiple')).toBe(true)
  expect(selector.props('filterable')).toBe(true)
  const preset = (label) => wrapper.findAll('button').find((b) => b.text() === label)
  expect(preset('后台只读').element.disabled).toBe(true)
  await preset('文件读写').trigger('click')
  expect(grant.tools).toEqual([read.name, write.name])
  await wrapper.get('input[aria-label="搜索工具名称或 ID"]').setValue('file_upload')
  expect(wrapper.get('[aria-label="工具清单"]').text()).toContain(write.name)
  expect(wrapper.get('[aria-label="工具清单"]').text()).toContain('可覆盖同名文件')
  expect(wrapper.get('[aria-label="工具清单"]').text()).not.toContain(read.name)
  await wrapper.get('input[type=checkbox]').setValue(true)
  await preset('后台只读').trigger('click')
  expect(grant.tools).toEqual([adminRead.name])
})
