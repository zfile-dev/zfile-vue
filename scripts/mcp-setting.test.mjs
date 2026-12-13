import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
import * as vue from 'vue'
import { compileScript, parse } from 'vue/compiler-sfc'

function load(path, dependencies = {}, globals = {}) {
  const source = readFileSync(new URL('../src/' + path, import.meta.url), 'utf8')
  const script = path.endsWith('.vue')
    ? compileScript(parse(source).descriptor, { id: 'mcp-test' }).content
    : source
  const { outputText } = ts.transpileModule(script, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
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
    (name) => (name === 'vue' ? vue : (dependencies[name] ?? {})),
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

function mountPage(t, requests) {
  const component = load(page + 'index.vue', {
    [api]: { hasHttpResponse: () => false, ...requests },
    '~/composables/admin/useSnapshotDirty': snapshot,
    '~/composables/admin/useSettingFieldChanges': changes,
    '~/composables/admin/useUnsavedChangesGuard': { default() {} },
    '~/composables/useEdition': {
      default: () => ({ proAuthorized: vue.ref(false), maxAuthorized: vue.ref(false) }),
    },
    '~/stores/global-config': { default: () => ({ serverAddress: '/proxy/' }) },
    '~/utils': utils,
  }).default
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  return scope.run(() => component.setup({}, { expose() {} }))
}

const response = (scopes, forceBackendAddress = '') => ({
  data: { enabled: true, scopes, forceBackendAddress, endpointPath: '/api/mcp' },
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
  assert.deepEqual(state.selectedScopes.value, ['file:read'])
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

test('权限未保存时仍可删除，禁止生成 Key，关闭时清除明文并中止手动复制', async () => {
  let created = 0
  let deleted = 0
  const props = vue.reactive({ disabled: false, dirty: true })
  const row = load(
    page + 'components/McpKeyRow.vue',
    {
      [api]: {
        createMcpKeyReq: async () => {
          created++
          return { data: { plainKey: 'sample' } }
        },
        deleteMcpKeyReq: async () => {
          deleted++
        },
      },
      '~/components/messageBox/messageBox': { default: { confirm: async () => true } },
    },
    { onBeforeUnmount() {} }
  ).default.setup(props, { expose() {}, emit() {} })
  await row.deleteKey()
  assert.equal(deleted, 1)
  await row.createKey()
  assert.equal(created, 0)
  props.dirty = false
  props.disabled = true
  await row.createKey()
  assert.equal(created, 0)
  props.disabled = false
  await Promise.all([row.createKey(), row.createKey()])
  assert.equal(created, 1)
  const manual = load('composables/useManualCopyDialog.ts')
  const dialog = manual.useManualCopyDialog()
  const { plainKey, controller } = row.keyDialog.value
  manual.openManualCopyDialog(plainKey, controller.signal)
  assert.equal(dialog.visible.value, true)
  row.closeKey()
  assert.equal(row.keyDialog.value, undefined)
  assert.equal(controller.signal.aborted, true)
  assert.equal(dialog.content.value, '')
  assert.equal(dialog.visible.value, false)
})
