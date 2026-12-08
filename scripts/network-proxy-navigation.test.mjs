import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { parse } from 'vue/compiler-sfc'
import {
  createMemoryHistory,
  createRouter,
  isNavigationFailure,
  NavigationFailureType,
} from 'vue-router'
import ts from 'typescript'

const source = await readFile(
  new URL('../src/components/admin/proxy/NetworkProxyManageDialog.vue', import.meta.url),
  'utf8'
)
const { descriptor } = parse(source)
const { outputText } = ts.transpileModule(
  descriptor.scriptSetup.content.replace(/^import .*$/gm, ''),
  { compilerOptions: { target: ts.ScriptTarget.ES2022 } }
)
const setup = new Function(
  'defineProps',
  'defineEmits',
  'useRouter',
  'onScopeDispose',
  'isNavigationFailure',
  'NavigationFailureType',
  outputText
)

const mount = async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/admin/storage-edit/:storageId', component: {} }],
  })
  await router.push('/admin/storage-edit/1?field=proxyId')
  const props = { visible: true }
  const events = []
  let dispose
  setup(
    () => props,
    () =>
      (...args) =>
        events.push(args),
    () => router,
    (cleanup) => {
      dispose = cleanup
    },
    isNavigationFailure,
    NavigationFailureType
  )
  return { router, props, events, dispose }
}

test('点击当前完整地址也会关闭代理池', async () => {
  const { router, events } = await mount()
  const failure = await router.push('/admin/storage-edit/1?field=proxyId')
  assert.ok(isNavigationFailure(failure, NavigationFailureType.duplicated))
  assert.deepEqual(events, [['update:visible', false]])
})

test('切换存储源或仅改变字段查询参数时关闭代理池', async () => {
  for (const target of [
    '/admin/storage-edit/2?field=proxyId',
    '/admin/storage-edit/1?field=path',
  ]) {
    const { router, events } = await mount()
    await router.push(target)
    assert.deepEqual(events, [['update:visible', false]])
  }
})

test('导航被拦截时保留代理池', async () => {
  const { router, events } = await mount()
  router.beforeEach(() => false)
  await router.push('/admin/storage-edit/2?field=proxyId')
  assert.deepEqual(events, [])
})

test('隐藏弹窗及卸载后不再发送关闭事件', async () => {
  const { router, props, events, dispose } = await mount()
  props.visible = false
  await router.push('/admin/storage-edit/1?field=proxyId')
  props.visible = true
  dispose()
  await router.push('/admin/storage-edit/2?field=proxyId')
  assert.deepEqual(events, [])
})
