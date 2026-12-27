import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { transpile } from './test-module.mjs'
import * as vue from 'vue'
import { compileScript, parse } from 'vue/compiler-sfc'

function load(path, dependencies = {}, globals = {}) {
  const source = readFileSync(new URL('../src/' + path, import.meta.url), 'utf8')
  const script = path.endsWith('.vue')
    ? compileScript(parse(source).descriptor, { id: 'mcp-test' }).content
    : source
  const outputText = transpile(script)
  const exports = {}
  const vars = {
    ref: vue.ref,
    shallowRef: vue.shallowRef,
    computed: vue.computed,
    watch: vue.watch,
    window: { location: { origin: 'https://files.test' } },
    useToast: () => ({ success() {}, error() {} }),
    ...globals,
  }
  new Function('require', 'exports', ...Object.keys(vars), outputText)(
    (name) => dependencies[name] ?? (name === 'vue' ? vue : {}),
    exports,
    ...Object.values(vars)
  )
  return exports
}

const api = '~/api/admin/admin-mcp'
const page = 'pages/admin/mcp-setting/'
const snapshot = load('composables/admin/useSnapshotDirty.ts')
const changes = load('composables/admin/useSettingFieldChanges.ts')
const utils = load('utils/models/path.ts')

function mountPage(t, requests, leave = async () => true, confirm = async () => {}) {
  const component = load(page + 'index.vue', {
    [api]: { hasHttpResponse: () => false, ...requests },
    '~/composables/admin/useSnapshotDirty': snapshot,
    '~/composables/admin/useSettingFieldChanges': changes,
    '~/composables/admin/useUnsavedChangesGuard': { default: () => leave },
    '~/composables/useEdition': {
      default: () => ({ proAuthorized: vue.ref(true), maxAuthorized: vue.ref(false) }),
    },
    '~/stores/global-config': { default: () => ({ serverAddress: '/proxy/' }) },
    '~/components/mcp/format': formatting,
    '~/components/messageBox/messageBox': { default: { confirm } },
  }).default
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  return scope.run(() => component.setup({}, { expose() {} }))
}

const response = (scopes, forceBackendAddress = '') => ({
  data: {
    enabled: true,
    revision: 'current',
    audit: null,
    scopes,
    policy: {
      access: 'off',
      users: [],
      limit: 3,
      days: 90,
      allowWrite: false,
    },
    forceBackendAddress,
    endpointPath: '/api/mcp',
  },
})

test('调用审计与服务设置一起重置、合并远端修改并提交', async (t) => {
  const remote = response(['file:read'])
  remote.data.audit = { mode: 'all', retentionDays: 90 }
  let submitted
  const state = mountPage(t, {
    loadMcpConfigReq: async () => structuredClone(remote),
    updateMcpConfigReq: async (request) => {
      submitted = request
      Object.assign(remote.data, request)
    },
  })
  await vue.nextTick()
  state.draft.value.audit.mode = 'off'
  assert.equal(state.dirty.value, true)
  state.reset()
  assert.equal(state.draft.value.audit.mode, 'all')
  state.draft.value.audit.retentionDays = 0
  assert.equal(state.saveDisabled.value, true)
  state.draft.value.audit.retentionDays = 7
  remote.data.audit.mode = 'write'
  remote.data.revision = 'new'
  await state.refresh()
  assert.deepEqual(state.draft.value.audit, { mode: 'write', retentionDays: 7 })
  state.selectedScopes.value = ['file:read', 'admin:read']
  await state.save()
  assert.deepEqual(submitted.audit, { mode: 'write', retentionDays: 7 })
  assert.deepEqual(submitted.scopes, ['file:read', 'admin:read'])
  assert.equal(submitted.revision, 'new')
  assert.equal(state.dirty.value, false)
})

test('加载时使用后端路径，刷新乱序时保留最新权限及本地草稿', async (t) => {
  const pending = []
  const state = mountPage(t, {
    loadMcpConfigReq: () => new Promise((resolve) => pending.push(resolve)),
  })
  pending.shift()(response(['admin:write']))
  await vue.nextTick()
  assert.equal(state.address.value, 'https://files.test/proxy/api/mcp')
  state.selectedScopes.value = ['file:read']
  const first = state.refresh()
  const second = state.refresh()
  pending.pop()(response(['admin:read'], 'https://backend.test/root/'))
  await second
  pending.pop()(response(['admin:write']))
  await first
  assert.equal(state.address.value, 'https://backend.test/root/api/mcp')
  assert.deepEqual(state.savedScopeLabels.value, ['后台配置与日志只读'])
  assert.deepEqual(state.selectedScopes.value, ['file:read', 'admin:read'])
  assert.equal(state.dirty.value, true)
  state.reset()
  assert.deepEqual(state.selectedScopes.value, ['admin:read'])
  assert.equal(state.dirty.value, false)
})

test('保存失败后草稿仍待保存，重试成功才更新已生效权限，非法强制地址不生成配置', async (t) => {
  let attempts = 0
  const state = mountPage(t, {
    loadMcpConfigReq: async () =>
      response(attempts === 2 ? ['file:read'] : ['admin:write'], 'file:///tmp'),
    updateMcpConfigReq: async () => {
      if (++attempts === 1) throw new Error('offline')
    },
  })
  await vue.nextTick()
  assert.equal(state.address.value, '')
  state.selectedScopes.value = ['file:read']
  await state.save()
  assert.equal(state.dirty.value, true)
  assert.deepEqual(state.savedScopeLabels.value, ['后台配置修改与连接测试'])
  await state.save()
  assert.equal(state.dirty.value, false)
  assert.deepEqual(state.savedScopeLabels.value, ['前台文件只读'])
})

test('刷新站点配置保留未提交的授权范围，重置回到服务端策略', async (t) => {
  const state = mountPage(t, { loadMcpConfigReq: async () => response(['file:read']) })
  await vue.nextTick()
  state.draft.value.policy.access = 'selected'
  state.draft.value.policy.users = [3]
  await state.refresh()
  assert.deepEqual(state.draft.value.policy.users, [3])
  assert.equal(state.dirty.value, true)
  state.reset()
  assert.equal(state.draft.value.policy.access, 'off')
  assert.equal(state.dirty.value, false)
})

const formatting = load('components/mcp/format.ts', {
  '~/utils/models/path': utils,
  '~/utils/models/time': { formatLocalDateTime: (time) => new Date(time).toISOString() },
})

function keyEditor(t, space, requests = {}, confirm = async () => {}) {
  const component = load(
    'components/mcp/McpKeyPanel.vue',
    {
      [api]: { ...requests, hasHttpResponse: () => false },
      './format': formatting,
      '~/components/messageBox/messageBox': { default: { confirm } },
      '~/composables/useToast': { useToast: () => ({ error() {}, success() {} }) },
    },
    { onBeforeUnmount() {}, nextTick: vue.nextTick }
  ).default
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  return scope.run(() => component.setup({ space, address: '' }, { expose() {}, emit() {} }))
}

test('个人密钥默认只读，按账户额度限制有效期，未指定存储源不可提交', (t) => {
  const editor = keyEditor(t, {
    actorId: 8,
    storages: [{ id: 11 }],
    days: 5,
    keys: [],
    tools: [
      { name: 'zfile_file_list', scope: 'file:read', scoped: true, operations: [] },
      {
        name: 'zfile_file_write_text',
        scope: 'file:write',
        scoped: true,
        operations: [],
      },
    ],
  })
  editor.open()
  assert.equal(editor.duration.value, 5)
  editor.draft.value.name = '文件助手'
  assert.equal(editor.validated(), undefined)
  assert.equal(editor.errorAt.value, 'scope')
  editor.draft.value.grant.storageIds.push(11)
  const spec = editor.validated()
  assert.deepEqual(spec.grant.tools, ['zfile_file_list'])
  assert.deepEqual(spec.grant.storageIds, [11])
  assert.equal(spec.grant.allStorages, false)
  assert.equal(spec.grant.operations.length, 0)
  editor.duration.value = 'custom'
  editor.fixed.value = Date.now() + 86400000 * 6
  assert.equal(editor.validated(), undefined)
  assert.equal(editor.errorAt.value, 'duration')
})

test('修改权限沿用原名称、有效期及版本，确认前不改动原授权', async (t) => {
  const key = {
    id: 7,
    name: '查阅资料',
    userId: 8,
    revision: 5,
    expiresAt: Date.now() + 86400000 * 30,
    grant: { allStorages: false, storageIds: [2], tools: ['zfile_file_list'], operations: [] },
  }
  const space = {
    enabled: true,
    actorId: 8,
    days: 5,
    keys: [key],
    storages: [{ id: 2 }, { id: 3 }],
    tools: [
      { name: 'zfile_file_list', scope: 'file:read', scoped: true, operations: [] },
      { name: 'zfile_file_upload', scope: 'file:write', scoped: true, operations: [] },
    ],
  }
  const saved = []
  let accepted = false
  const editor = keyEditor(
    t,
    space,
    {
      editMcpKeyReq: async (id, spec) => saved.push([id, spec]),
    },
    async () => {
      if (!accepted) throw new Error('cancel')
    }
  )
  editor.open(key)
  editor.edit('permissions')
  assert.equal(editor.title.value, '修改权限')
  assert.equal(editor.grantChanged.value, false)
  const grant = editor.draft.value.grant
  grant.storageIds.push(3)
  grant.tools.push('zfile_file_upload')
  await editor.save()
  assert.equal(saved.length, 0)
  assert.deepEqual(key.grant.storageIds, [2])
  assert.deepEqual(key.grant.tools, ['zfile_file_list'])
  accepted = true
  await editor.save()
  assert.deepEqual(saved, [
    [
      key.id,
      {
        name: key.name,
        revision: key.revision,
        expiresAt: key.expiresAt,
        grant: {
          allStorages: false,
          storageIds: [2, 3],
          tools: ['zfile_file_list', 'zfile_file_upload'],
          operations: [],
        },
      },
    ],
  ])
})

test('权限入口只对服务开启时本人未过期、未撤销的密钥开放', (t) => {
  const space = { actorId: 1, enabled: true }
  const key = { userId: 1, expiresAt: 0, enabled: false }
  assert.equal(formatting.canEditKey(space, key), true)
  for (const row of [
    { ...key, userId: 2 },
    { ...key, revoked: true },
    { ...key, expiresAt: 1 },
  ]) {
    const editor = keyEditor(t, space)
    editor.open(row)
    editor.edit('permissions')
    assert.equal(editor.title.value, '密钥详情')
    assert.equal(editor.draft.value, undefined)
  }
  assert.equal(formatting.canEditKey({ ...space, enabled: false }, key), false)
})

test('工具详情按类别查询，保留已下架工具和未开放分档的受限原因', () => {
  const component = load('components/mcp/McpGrantDetails.vue', { './format': formatting }).default
  const props = vue.reactive({
    state: 'active',
    space: { enabled: true, tools: [{ name: 'zfile_file_list', scope: 'file:read' }] },
    entry: {
      grant: { tools: ['zfile_user_save', 'zfile_file_list', 'zfile_legacy_tool'] },
      unavailableTools: { missing: ['zfile_legacy_tool'], 'admin:write': ['zfile_user_save'] },
    },
  })
  const view = component.setup(props, { expose() {}, emit() {} })
  const groups = () => view.groups.value.map((g) => g.name)
  assert.deepEqual(groups(), ['文件管理', '用户管理', '其他'])
  assert.equal(view.restricted.value, 2)
  view.restrictedOnly.value = true
  assert.deepEqual(groups(), ['用户管理', '其他'])
  assert.match(view.groups.value[0].rows[0].reason, /后台写入/)
  view.search.value = ' LEGACY '
  assert.deepEqual(groups(), ['其他'])
  assert.match(view.groups.value[0].rows[0].reason, /当前版本/)
  view.search.value = '文件管理'
  assert.deepEqual(groups(), [])
  props.state = 'expired'
  assert.equal(view.restricted.value, 3)
  assert.equal(view.groups.value[0].rows[0].reason, '密钥已过期')
})

test('新建成功后只保留一次显示，关闭即中止复制并清除结果', async (t) => {
  let issued
  const editor = keyEditor(
    t,
    {
      actorId: 1,
      storages: [],
      days: 90,
      keys: [],
      tools: [{ name: 'zfile_file_info', scope: 'file:read', scoped: true, operations: [] }],
    },
    {
      async createMcpKeyReq(spec) {
        issued = spec
        return { data: { id: 9, plainKey: 'one-time-value' } }
      },
    }
  )
  editor.open()
  editor.draft.value.name = '开发环境'
  editor.draft.value.grant.allStorages = true
  await editor.save()
  assert.equal(issued.name, '开发环境')
  assert.equal(editor.secret.value.key.id, 9)
  const { signal } = editor.secret.value.abort
  editor.closed()
  assert.equal(signal.aborted, true)
  assert.equal(editor.secret.value, undefined)
  assert.equal(editor.draft.value, undefined)
})

test('状态优先级和审计摘要能区分撤销、过期、受限以及批量遗漏', () => {
  const key = { expiresAt: 100, enabled: true, limited: true }
  assert.equal(formatting.keyState(key, 99), 'limited')
  assert.equal(formatting.keyState(key, 100), 'expired')
  assert.equal(formatting.keyState({ ...key, revoked: true }, 200), 'revoked')
  const summary = formatting.visibleTarget({
    deleteItemsCount: 3,
    deleteItems: [{ path: '/项目/', name: '说明.txt', type: 'FILE' }],
  })
  assert.equal(summary[1].value, '/项目/说明.txt\n另有 2 项未展示')
})

test('刷新保留本地密钥上限并采用远端收紧的准入与写权限，保存携带新版本', async (t) => {
  let remote = response(['file:read', 'file:write'])
  remote.data.policy.access = 'all'
  remote.data.policy.allowWrite = true
  let sent
  const state = mountPage(t, {
    loadMcpConfigReq: async () => remote,
    updateMcpConfigReq: async (payload) => {
      sent = payload
      remote = { data: structuredClone(payload) }
    },
  })
  await vue.nextTick()
  state.draft.value.policy.limit = 8
  state.selectedScopes.value = ['file:read', 'file:write', 'admin:read']
  remote = response(['file:read'])
  remote.data.revision = 'new'
  await state.refresh()
  assert.equal(state.draft.value.policy.limit, 8)
  assert.equal(state.draft.value.policy.access, 'off')
  assert.equal(state.draft.value.policy.allowWrite, false)
  assert.ok(state.remoteChanges.value.includes('个人准入'))
  assert.deepEqual(state.selectedScopes.value, ['file:read', 'admin:read'])
  await state.save()
  assert.equal(sent.revision, 'new')
  assert.equal(sent.policy.allowWrite, false)
  assert.equal(state.dirty.value, false)
})

test('保存遇到版本冲突后拒绝直接重试，刷新冲突字段时采用最新值', async (t) => {
  const remote = response(['file:read'])
  let attempts = 0
  const state = mountPage(t, {
    loadMcpConfigReq: async () => structuredClone(remote),
    updateMcpConfigReq: async () => {
      attempts++
      throw { response: { status: 409 } }
    },
  })
  await vue.nextTick()
  let focused = false
  state.conflictNotice.value = {
    focus: () => {
      focused = true
    },
  }
  state.draft.value.policy.limit = 10
  await state.save()
  await vue.nextTick()
  assert.equal(focused, true)
  assert.equal(state.stale.value, true)
  await state.save()
  assert.equal(attempts, 1)
  remote.data.policy.limit = 5
  await state.refresh()
  assert.equal(state.draft.value.policy.limit, 5)
  assert.deepEqual(state.remoteChanges.value, ['密钥上限'])
  assert.equal(state.dirty.value, false)
  assert.equal(state.stale.value, false)
})

test('继续编辑保留草稿，放弃并切换页签会清空草稿', async (t) => {
  let discard = false
  const state = mountPage(
    t,
    { loadMcpConfigReq: async () => response(['file:read']) },
    async () => discard
  )
  await vue.nextTick()
  state.draft.value.enabled = false
  assert.equal(await state.confirmNavigation(), false)
  assert.equal(state.dirty.value, true)
  discard = true
  assert.equal(await state.confirmNavigation(), true)
  assert.equal(state.draft.value.enabled, true)
  assert.equal(state.dirty.value, false)
})

test('日志查询的目标摘要显示日志类型', () => {
  assert.equal(formatting.formatTarget({ source: 'audit' }), '系统操作审计日志')
})

test('审计摘要逐项展示存储源字段，路径简写只用于删除和分享条目', () => {
  const list = formatting.visibleTarget({
    fields: { name: '资料', type: 'webdav', enable: false, mountPath: '/团队' },
    parameters: { url: 'https://files.test', password: '变更' },
    shareEntries: [{ name: '归档', path: '/资料', type: 'FOLDER' }],
  })
  assert.equal(list[0].value, '名称 资料 · 类型 webdav · 启用状态 否 · 挂载路径 /团队')
  assert.equal(list[1].value, '连接地址 https://files.test · 密码 变更')
  assert.equal(list[2].value, '/资料/归档/')
})

test('失效的指定存储源需显式移除，范围不会自行扩大', (t) => {
  const space = {
    actorId: 8,
    days: 5,
    keys: [],
    storages: [{ id: 2 }],
    tools: [{ name: 'zfile_file_list', scope: 'file:read', scoped: true, operations: [] }],
  }
  const editor = keyEditor(t, space)
  editor.open({
    id: 4,
    name: '助手',
    expiresAt: Date.now() + 10000,
    revision: 1,
    grant: { storageIds: [7], allStorages: false, tools: ['zfile_file_list'], operations: [] },
  })
  editor.edit()
  const grant = editor.draft.value.grant
  assert.deepEqual(formatting.unavailableStores(space, grant), [7])
  assert.equal(editor.storeCount.value, 0)
  grant.storageIds.push(2)
  assert.equal(editor.storeCount.value, 1)
  assert.equal(editor.validated(), undefined)
  assert.match(editor.error.value, /移除/)
  grant.storageIds = []
  assert.equal(editor.validated(), undefined)
  assert.equal(grant.allStorages, false)
  grant.storageIds = [2]
  assert.deepEqual(editor.validated().grant.storageIds, [2])
})

test('打开日志抽屉的旧响应不能覆盖调级后返回的级别与恢复时间', async (t) => {
  const pending = []
  let mounted
  const monitor = load('composables/admin/useLogMonitor.ts', {
    vue: {
      ...vue,
      onMounted(callback) {
        mounted = callback
      },
      onUnmounted() {},
    },
    '~/stores/global-config': { default: () => ({}) },
    '~/composables/admin/useSystemLogDownload': { default: () => ({}) },
    '~/api/admin/admin-log': {
      getLogFilesReq: async () => ({ data: [] }),
      getLogLevelsReq: () => new Promise((resolve) => pending.push(resolve)),
      setLogLevelReq: async () => {},
    },
  }).default
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const state = scope.run(monitor)
  await mounted()
  assert.equal(pending.length, 0)
  state.showLevelDrawer.value = true
  await vue.nextTick()
  assert.equal(state.levelsLoading.value, true)
  const change = state.handleLevelChange('root', 'DEBUG')
  await vue.nextTick()
  const active = { name: 'root', level: 'DEBUG', expiresAt: Date.now() + 300000 }
  pending.pop()({ data: { loggers: [active] } })
  await change
  pending.shift()({ data: { loggers: [{ name: 'root', level: 'INFO' }] } })
  await vue.nextTick()
  assert.equal(state.levelsLoading.value, false)
  assert.deepEqual(state.loggers.value, [active])
})

test('Pro 到期后舍弃不可见的授权草稿，仍可停用服务并关闭准入', async (t) => {
  const remote = response(['file:read'])
  remote.data.policy.access = 'all'
  let saved
  const state = mountPage(t, {
    loadMcpConfigReq: async () => structuredClone(remote),
    updateMcpConfigReq: async (payload) => {
      saved = payload
      remote.data.policy = payload.policy
    },
  })
  await vue.nextTick()
  state.draft.value.policy.allowWrite = true
  state.draft.value.enabled = false
  state.proAuthorized.value = false
  await vue.nextTick()
  await vue.nextTick()
  assert.equal(state.draft.value.policy.allowWrite, false)
  assert.equal(state.draft.value.enabled, false)
  await state.save()
  assert.equal(saved.policy.access, 'all')
  assert.equal(saved.enabled, false)
  state.draft.value.policy.access = 'off'
  await state.save()
  assert.equal(saved.policy.access, 'off')
})

test('部分展示的批量删除按全量统计区分目录与文件，权限清空和规则裁决可读', () => {
  const title = (target) => formatting.toolLabel({}, 'zfile_file_delete', target)
  const target = { deleteItemsCount: 31, deleteItems: Array(30).fill({ type: 'FILE' }) }
  assert.equal(title({ ...target, deleteFolderCount: 1 }), '删除 30 个文件和 1 个目录')
  assert.equal(title({ ...target, deleteFolderCount: 31 }), '删除 31 个目录')
  assert.equal(title({ ...target, deleteFolderCount: 0 }), '删除 31 个文件')
  assert.equal(title(target), '删除 31 个条目')
  const values = formatting.visibleTarget({
    fields: { defaultPermissionsCount: 0, defaultPermissions: [] },
    items: [{ decision: 'deny', scopeType: 'users', userIds: [42] }],
    service: 'onlyOffice',
  })
  assert.equal(values[0].value, '默认权限 清空')
  assert.match(values[1].value, /拒绝.*仅指定用户.*用户 ID 42/)
  assert.equal(
    formatting.toolLabel({}, 'zfile_user_save', { id: 1, fields: {} }),
    '修改管理员资料与授权'
  )
  assert.equal(values[2].label, '服务')
})

test('编辑密钥只改名称不重写授权，明确调整权限时提示被移除的附加授权', async (t) => {
  const key = {
    id: 8,
    name: '助手',
    revision: 3,
    expiresAt: 0,
    userId: 1,
    grant: {
      allStorages: true,
      storageIds: [],
      tools: ['zfile_config_patch', 'read'],
      operations: ['sensitive'],
    },
  }
  const space = {
    actorId: 1,
    keys: [key],
    storages: [],
    tools: [
      { name: 'read', scope: 'file:read', scoped: true, operations: [] },
      {
        name: 'zfile_config_patch',
        scope: 'admin:write',
        scoped: false,
        operations: ['sensitive'],
      },
    ],
  }
  const saved = []
  const prompts = []
  const open = () => {
    const editor = keyEditor(
      t,
      space,
      {
        editMcpKeyReq: async (id, data) => saved.push([id, data]),
      },
      async (message) => prompts.push(message)
    )
    editor.open(key)
    editor.edit()
    return editor
  }
  const editor = open()
  editor.draft.value.grant.tools.reverse()
  editor.draft.value.name = '新助手'
  await editor.save()
  assert.deepEqual(saved[0], [8, { name: '新助手', revision: 3, expiresAt: 0 }])
  assert.match(prompts[0], /保持不变/)
  assert.doesNotMatch(prompts[0], /传输会话将失效/)
  const change = open()
  change.draft.value.grant.tools = ['read']
  await change.save()
  assert.match(prompts[1], /移除.*更改登录安全/)
  assert.match(prompts[1], /权限修改将在下次请求时生效/)
  assert.deepEqual(saved[1][1].grant.operations, [])
})

test('已隐藏的无效输入沿用已保存策略，可见的无效输入仍阻止保存', async (t) => {
  const remote = response(['file:read'], 'https://name:pass@files.test/root/')
  Object.assign(remote.data.policy, { access: 'all', limit: 4, days: 120 })
  let saved
  const state = mountPage(t, {
    loadMcpConfigReq: async () => structuredClone(remote),
    updateMcpConfigReq: async (payload) => {
      saved = payload
      remote.data.policy = payload.policy
    },
  })
  await vue.nextTick()
  const policy = state.draft.value.policy
  Object.assign(policy, { limit: undefined, days: null })
  await state.save()
  assert.equal(saved, undefined)
  Object.assign(policy, { access: 'off' })
  await state.save()
  assert.deepEqual(saved.policy, {
    access: 'off',
    users: [],
    limit: 4,
    days: 120,
    allowWrite: false,
  })
  assert.equal(state.dirty.value, false)
  assert.equal(state.address.value, '')
})

test('收紧站点工具范围只提示持有相关工具的密钥', async (t) => {
  const remote = response(['admin:read', 'file:write'])
  const prompts = []
  const state = mountPage(
    t,
    {
      loadMcpConfigReq: async () => structuredClone(remote),
      updateMcpConfigReq: async (payload) => {
        remote.data.scopes = payload.scopes
      },
    },
    undefined,
    async (message) => {
      assert.equal(state.saving.value, false)
      prompts.push(message)
    }
  )
  await vue.nextTick()
  const key = (name) => ({
    name,
    enabled: true,
    userId: 1,
    grant: { tools: [name], operations: [] },
  })
  state.workspace.value = {
    keys: [key('查询'), key('上传')],
    tools: [
      { name: '查询', scope: 'admin:read' },
      { name: '上传', scope: 'file:write' },
    ],
  }
  state.selectedScopes.value = ['file:write']
  await state.save()
  assert.match(prompts[0], /1 把.*查询/)
  assert.doesNotMatch(prompts[0], /上传/)
})

test('接入页和一次性弹窗共用配置提示词，仅创建和轮换结果带完整密钥', async () => {
  const copies = []
  const component = load('components/mcp/McpAgentPrompt.vue', {
    '~/utils': { copyToClipboard: async (text, _message, signal) => copies.push({ text, signal }) },
  }).default
  const props = vue.reactive({ address: 'https://files.test/api/mcp' })
  const state = component.setup(props, { expose() {} })
  await state.copyPrompt()
  assert.ok(copies[0].text.includes(props.address))
  assert.match(copies[0].text, /我的密钥是 <YOUR_MCP_KEY>/)
  assert.match(copies[0].text, /Authorization.*Bearer/)
  assert.match(copies[0].text, /tools\/list/)
  const { signal } = new AbortController()
  props.address = 'https://other.test/sub/api/mcp'
  props.plainKey = 'test-only-placeholder'
  props.signal = signal
  await state.copyPrompt()
  assert.ok(copies[1].text.includes(props.address))
  assert.ok(!copies[1].text.includes('files.test'))
  assert.ok(copies[1].text.includes('我的密钥是 ' + props.plainKey))
  assert.doesNotMatch(copies[1].text, /YOUR_MCP_KEY/)
  assert.equal(copies[1].signal, signal)
  delete props.plainKey
  await state.copyPrompt()
  assert.equal(copies[2].text.includes('test-only-placeholder'), false)
})

test('客户端配置示例保留密钥占位符', () => {
  const component = load('components/mcp/McpClientConfig.vue').default
  const props = { address: 'https://files.test/api/mcp' }
  const state = component.setup(props, { expose() {} })
  state.client.value = 'deepseek'
  const yaml = state.snippets.value[0].text
  assert.match(yaml, /transport: streamable-http/)
  assert.ok(yaml.includes(JSON.stringify(props.address)))
  assert.match(yaml, /Authorization: "Bearer <YOUR_MCP_KEY>"/)
  state.client.value = 'doubao'
  const fields = state.snippets.value[0].text
  assert.ok(fields.includes(props.address))
  assert.match(fields, /Authorization: Bearer <YOUR_MCP_KEY>/)
})
