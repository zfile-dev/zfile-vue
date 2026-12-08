import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import * as vue from 'vue'
import ts from 'typescript'

const loadModule = async (path, dependencies = {}) => {
  const source = await readFile(new URL(path, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  new Function('require', 'exports', outputText)((name) => {
    if (name === 'vue') return vue
    if (name in dependencies) return dependencies[name]
    throw new Error(`未提供测试依赖：${name}`)
  }, exports)
  return exports
}

const deferred = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const { useAdminPagedList } = await loadModule('../src/composables/admin/useAdminPagedList.ts')
const mountPagedList = (t) => {
  const requests = []
  const scope = vue.effectScope()
  const state = scope.run(() =>
    useAdminPagedList(() => {
      const request = deferred()
      requests.push(request)
      return request.promise
    })
  )
  t.after(() => scope.stop())
  return { state, requests, scope }
}

for (const firstToFinish of [0, 1]) {
  test(`分页查询仅由最新请求更新数据与加载状态，先完成请求 ${firstToFinish + 1}`, async (t) => {
    const { state, requests } = mountPagedList(t)
    const tasks = [state.loadData(), state.loadData()]
    requests[firstToFinish].resolve({
      data: [{ id: firstToFinish + 1 }],
      dataCount: firstToFinish + 10,
    })
    await tasks[firstToFinish]
    assert.equal(state.loading.value, firstToFinish === 0)
    assert.equal(state.initialLoading.value, firstToFinish === 0)
    assert.deepEqual(state.pageData.value, firstToFinish === 0 ? [] : [{ id: 2 }])
    requests[1 - firstToFinish].resolve({
      data: [{ id: 2 - firstToFinish }],
      dataCount: 11 - firstToFinish,
    })
    await tasks[1 - firstToFinish]
    assert.deepEqual(state.pageData.value, [{ id: 2 }])
    assert.equal(state.total.value, 11)
    assert.equal(state.loading.value, false)
  })
}

test('过期请求失败不结束新请求的加载状态，错误仍透传', async (t) => {
  const { state, requests } = mountPagedList(t)
  const old = state.loadData()
  const current = state.loadData()
  const error = new Error('查询失败')
  requests[0].reject(error)
  await assert.rejects(old, (actual) => actual === error)
  assert.equal(state.loading.value, true)
  requests[1].resolve({ data: [{ id: 2 }], dataCount: 1 })
  await current
  assert.equal(state.loading.value, false)
})

test('最新请求失败后结束加载并允许重试', async (t) => {
  const { state, requests } = mountPagedList(t)
  const failed = state.loadData()
  requests[0].reject(new Error('查询失败'))
  await assert.rejects(failed, /查询失败/)
  assert.equal(state.loading.value, false)
  assert.equal(state.initialLoading.value, false)
  const retry = state.loadData()
  requests[1].resolve({ data: [{ id: 3 }], dataCount: 1 })
  await retry
  assert.deepEqual(state.pageData.value, [{ id: 3 }])
})

test('查询所属作用域销毁后不写入迟到的数据', async (t) => {
  const { state, requests, scope } = mountPagedList(t)
  const task = state.loadData()
  scope.stop()
  requests[0].resolve({ data: [{ id: 1 }], dataCount: 1 })
  await task
  assert.deepEqual(state.pageData.value, [])
  assert.equal(state.total.value, 0)
})

const mountLinkList = async (
  t,
  { mode = 'admin', resolvePaths = async (rows) => rows, initialError } = {}
) => {
  const { useLinkListTable } = await loadModule('../src/composables/link/useLinkListTable.ts', {
    '@vueuse/core': { useElementSize: () => ({ height: vue.ref(0) }) },
    '~/utils/http-error': await loadModule('../src/utils/http-error.ts'),
    '~/utils/user-visible-path': { resolveUserVisiblePaths: resolvePaths },
    '~/stores/global-config': { default: () => ({ adminTable: { size: 'default' } }) },
    '~/stores/storage-config': { default: () => ({ loginInfo: { isLogin: true } }) },
  })
  const scope = vue.effectScope()
  const props = vue.reactive({ active: false, mode })
  const requests = []
  const events = []
  const state = scope.run(() =>
    useLinkListTable(props, (...event) => events.push(event), {
      fetcher: (params) => {
        const request = { ...deferred(), params }
        requests.push(request)
        return request.promise
      },
      normalize: (row) => row,
      pathField: 'path',
    })
  )
  t.after(() => scope.stop())
  props.active = true
  await vue.nextTick()
  const loaded = new Promise((resolve) =>
    scope.run(() => vue.watch(state.loading, () => resolve(), { once: true }))
  )
  if (initialError) requests[0].reject(initialError)
  else requests[0].resolve({ data: [{ id: 'initial' }], dataCount: 1 })
  await loaded
  return { state, requests, props, events, scope }
}

test('链接列表首次失败后展示错误，重试成功后切换到表格', async (t) => {
  const { state, requests } = await mountLinkList(t, { initialError: new Error('连接中断') })
  assert.equal(state.loadError.value, '连接中断')
  assert.equal(state.loading.value, false)
  assert.equal(state.firstLoadCompleted.value, false)
  const retry = state.fetchList()
  requests[1].resolve({ data: [], dataCount: 0 })
  await retry
  assert.equal(state.loadError.value, '')
  assert.equal(state.firstLoadCompleted.value, true)
})

for (const firstToFinish of [1, 2]) {
  test(`链接列表加载中接受新查询且仅采用最新结果，先完成请求 ${firstToFinish}`, async (t) => {
    const { state, requests } = await mountLinkList(t)
    state.pagination.page = 4
    const first = state.applyFilters({ keyword: 'first' })
    const second = state.applyFilters({ keyword: 'second' })
    assert.deepEqual(
      requests.slice(1).map(({ params }) => [params.keyword, params.page]),
      [
        ['first', 1],
        ['second', 1],
      ]
    )
    const tasks = { 1: first, 2: second }
    requests[firstToFinish].resolve({
      data: [{ id: firstToFinish }],
      dataCount: firstToFinish * 10,
    })
    await tasks[firstToFinish]
    assert.equal(state.loading.value, firstToFinish === 1)
    requests[3 - firstToFinish].resolve({
      data: [{ id: 3 - firstToFinish }],
      dataCount: (3 - firstToFinish) * 10,
    })
    await tasks[3 - firstToFinish]
    assert.deepEqual(state.list.value, [{ id: 2 }])
    assert.equal(state.pagination.total, 20)
  })
}

test('链接路径转换期间开始新查询，旧转换结果不覆盖新列表', async (t) => {
  const paths = deferred()
  const started = deferred()
  const { state, requests } = await mountLinkList(t, {
    mode: 'user',
    resolvePaths: (rows) => {
      if (rows[0].id !== 'first') return Promise.resolve(rows)
      started.resolve()
      return paths.promise
    },
  })
  const first = state.applyFilters({ keyword: 'first' })
  requests[1].resolve({ data: [{ id: 'first' }], dataCount: 10 })
  await started.promise
  const second = state.applyFilters({ keyword: 'second' })
  requests[2].resolve({ data: [{ id: 'second' }], dataCount: 20 })
  await second
  paths.resolve([{ id: 'first', path: '/old' }])
  await first
  assert.deepEqual(state.list.value, [{ id: 'second' }])
  assert.equal(state.pagination.total, 20)
})

test('链接列表关闭后忽略在途结果，重新打开可以立即加载', async (t) => {
  const { state, requests, props } = await mountLinkList(t)
  const old = state.applyFilters({ keyword: 'old' })
  props.active = false
  await vue.nextTick()
  assert.equal(state.loading.value, false)
  requests[1].resolve({ data: [{ id: 'old' }], dataCount: 9 })
  await old
  assert.deepEqual(state.list.value, [])
  assert.equal(state.pagination.total, 0)
  props.active = true
  await vue.nextTick()
  assert.equal(requests.length, 3)
  const loaded = new Promise((resolve) => vue.watch(state.loading, () => resolve(), { once: true }))
  requests[2].resolve({ data: [{ id: 'reopened' }], dataCount: 1 })
  await loaded
  assert.deepEqual(state.list.value, [{ id: 'reopened' }])
})

test('链接列表过期请求失败不结束新查询，最新请求失败后可以重试', async (t) => {
  const { state, requests } = await mountLinkList(t)
  const old = state.applyFilters({ keyword: 'old' })
  const latest = state.applyFilters({ keyword: 'latest' })
  requests[1].reject(new Error('旧查询失败'))
  await assert.rejects(old, /旧查询失败/)
  assert.equal(state.loading.value, true)
  requests[2].reject(new Error('当前查询失败'))
  await assert.rejects(latest, /当前查询失败/)
  assert.equal(state.loadError.value, '当前查询失败')
  assert.equal(state.firstLoadCompleted.value, true)
  assert.deepEqual(state.list.value, [{ id: 'initial' }])
  assert.equal(state.loading.value, false)
  const retry = state.fetchList()
  requests[3].resolve({ data: [{ id: 'retried' }], dataCount: 1 })
  await retry
  assert.equal(state.loadError.value, '')
  assert.deepEqual(state.list.value, [{ id: 'retried' }])
})

test('链接删除后空页回退期间保持加载状态，回退结果不覆盖后续搜索', async (t) => {
  const { state, requests } = await mountLinkList(t)
  state.pagination.page = 3
  const old = state.fetchList()
  requests[1].resolve({ data: [], dataCount: 11 })
  await vue.nextTick()
  assert.equal(requests[2].params.page, 2)
  assert.equal(state.loading.value, true)
  const current = state.applyFilters({ keyword: 'current' })
  requests[3].resolve({ data: [{ id: 'current' }], dataCount: 1 })
  await current
  requests[2].resolve({ data: [{ id: 'old-page' }], dataCount: 11 })
  await old
  assert.deepEqual(state.list.value, [{ id: 'current' }])
  assert.equal(state.pagination.page, 1)
  assert.equal(state.pagination.total, 1)
})

test('链接列表卸载后不提交在途结果或发送状态事件', async (t) => {
  const { state, requests, scope, events } = await mountLinkList(t)
  const task = state.applyFilters({ keyword: 'pending' })
  scope.stop()
  const before = events.length
  requests[1].resolve({ data: [{ id: 'pending' }], dataCount: 9 })
  await task
  assert.deepEqual(state.list.value, [{ id: 'initial' }])
  assert.equal(state.pagination.total, 1)
  assert.equal(events.length, before)
})
