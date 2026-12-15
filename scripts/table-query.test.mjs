import { loadModule } from './test-module.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as vue from 'vue'

import { deferred } from './deferred.mjs'

const { buildDateRange, tableDatePicker } = await loadModule(
  'composables/admin/useAdminTableFilter.ts'
)

test('列表日期快捷筛选按 GMT+8 跨日，包含今天且只发送日期', () => {
  const midnight = new Date('2024-02-29T16:00:00Z')
  assert.equal(tableDatePicker.valueFormat, 'YYYY-MM-DD')
  assert.deepEqual(buildDateRange('today', new Date(midnight.getTime() - 1)), [
    '2024-02-29',
    '2024-02-29',
  ])
  assert.deepEqual(buildDateRange('today', midnight), ['2024-03-01', '2024-03-01'])
  assert.deepEqual(buildDateRange('7d', midnight), ['2024-02-24', '2024-03-01'])
  assert.deepEqual(buildDateRange('30d', midnight), ['2024-02-01', '2024-03-01'])
  assert.deepEqual(buildDateRange('all', midnight), [])
})

const pagination = await loadModule('../src/utils/pagination.ts')
const { useAdminPagedList } = await loadModule('../src/composables/admin/useAdminPagedList.ts', {
  '~/utils/pagination': pagination,
  '~/utils/http-error': await loadModule('../src/utils/http-error.ts'),
})
const { useAdminLogList } = await loadModule('composables/admin/useAdminLogList.ts', {
  '~/composables/admin/useAdminPagedList': { useAdminPagedList },
})

test('日志删除只使用当前成功查询，重置失败、查询中和待提交关键词均禁止删除', async (t) => {
  const params = vue.reactive({ page: 1, limit: 10, types: ['file'] })
  const requests = []
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const state = scope.run(() =>
    useAdminLogList(
      (query) => {
        const request = { ...deferred(), query }
        requests.push(request)
        return request.promise
      },
      params,
      () => params,
      () => params.types.length > 0
    )
  )
  const first = state.loadData()
  requests[0].resolve({ data: [{ id: 1 }], dataCount: 1 })
  await first
  const target = state.deleteTarget.value
  assert.equal(target.all, false)
  assert.equal(target.total, 1)
  state.keywordPending.value = true
  assert.equal(state.deleteTarget.value, null)
  state.keywordPending.value = false
  params.types.pop()
  assert.deepEqual(target.params.types, ['file'])
  assert.equal(state.deleteTarget.value, null)
  const reset = state.loadData()
  assert.equal(state.deleteTarget.value, null)
  requests[1].reject(new Error('重置失败'))
  await assert.rejects(reset)
  assert.equal(state.loadError.value, '重置失败')
  assert.equal(state.showList.value, true)
  assert.equal(state.deleteTarget.value, null)
  const retry = state.loadData()
  const latest = state.loadData()
  requests[3].resolve({ data: [{ id: 2 }], dataCount: 20 })
  await latest
  requests[2].reject(new Error('过期请求'))
  await assert.rejects(retry)
  assert.equal(state.loadError.value, '')
  assert.equal(state.deleteTarget.value.total, 20)
  assert.equal(state.deleteTarget.value.all, true)
})

const { useAdminLogDelete } = await loadModule(
  'composables/admin/useAdminBatchDelete.ts',
  { '~/components/messageBox/messageBox': { default: {} } },
  { useToast: () => ({ warning() {}, success() {} }) }
)

function logDeleteFixture(overrides = {}) {
  const calls = []
  const pageRows = [{ id: 21 }, { id: 22 }]
  const props = vue.shallowReactive({
    pageRows,
    selectedRows: [...pageRows],
    target: { total: 22, params: { page: 3, username: 'demo' }, all: false },
    reload: () => calls.push('reload'),
    deleteRows: async ({ ids }) => calls.push(['ids', ids]),
    deleteQuery: async (params, all) => calls.push(['query', params, all]),
    ...overrides,
  })
  const flow = useAdminLogDelete(props)
  return { flow, props, calls }
}

test('末页全选可以选择范围，取消后重开仍默认仅删除本页 ID', async () => {
  const { flow, calls } = logDeleteFixture()
  flow.open()
  assert.equal(flow.pending.value.canExpand, true)
  flow.scope.value = 'query'
  flow.visible.value = false
  await flow.confirm()
  assert.deepEqual(calls, [])
  flow.open()
  assert.equal(flow.scope.value, 'page')
  await Promise.all([flow.confirm(), flow.confirm()])
  assert.deepEqual(calls, [['ids', [21, 22]], 'reload'])
})

test('删除请求已发送后取消勾选，成功时仍刷新列表', async () => {
  const request = deferred()
  const { flow, props, calls } = logDeleteFixture({ deleteRows: () => request.promise })
  flow.open()
  const pending = flow.confirm()
  props.selectedRows = []
  assert.deepEqual(calls, [])
  request.resolve()
  await pending
  assert.deepEqual(calls, ['reload'])
})

test('部分选择、只有一页、未筛选的审计日志均不能跨页', async () => {
  for (const props of [
    { selectedRows: [{ id: 22 }] },
    { target: { total: 2, params: { username: 'demo' }, all: false } },
    { target: { total: 22, params: {}, all: true } },
  ]) {
    const { flow, calls } = logDeleteFixture(props)
    flow.open()
    assert.equal(flow.pending.value.canExpand, false)
    flow.scope.value = 'query'
    await flow.confirm()
    assert.deepEqual(calls, [])
    flow.open()
    await flow.confirm()
    assert.deepEqual(calls, [['ids', props.selectedRows ? [22] : [21, 22]], 'reload'])
  }
})

test('只有明确选择全部页后才提交筛选快照或显式全量确认', async () => {
  for (const all of [false, true]) {
    const params = all ? { page: 1 } : { page: 1, username: 'demo' }
    const { flow, calls } = logDeleteFixture({
      allowUnfiltered: all,
      target: { total: 30, params, all },
    })
    flow.open()
    flow.scope.value = 'query'
    await flow.confirm()
    assert.deepEqual(calls, [['query', params, all], 'reload'])
  }
})

test('重新查询、勾选变化或失效的列表不能沿用旧确认', async () => {
  for (const change of [
    (props) => {
      props.target = { ...props.target }
    },
    (props) => {
      props.selectedRows = [{ id: 21 }]
    },
    (props) => {
      props.target = null
    },
  ]) {
    const { flow, props, calls } = logDeleteFixture()
    flow.open()
    flow.scope.value = 'query'
    change(props)
    await flow.confirm()
    assert.deepEqual(calls, [])
  }
})

test('无勾选、重复 ID、跨页残留或没有有效查询结果时不能发起删除', () => {
  for (const options of [
    { selectedRows: [] },
    { selectedRows: [{ id: 21 }, { id: 21 }] },
    { selectedRows: [{ id: 21 }, { id: 23 }] },
    { target: null },
  ]) {
    const { flow } = logDeleteFixture(options)
    flow.open()
    assert.equal(flow.visible.value, false)
  }
})

const mountPagedList = (t, params) => {
  const requests = []
  const scope = vue.effectScope()
  const state = scope.run(() =>
    useAdminPagedList(() => {
      const request = deferred()
      requests.push(request)
      return request.promise
    }, params)
  )
  t.after(() => scope.stop())
  return { state, requests, scope }
}

test('分页请求要求数组和非负整数总数，保留有效响应的其他字段', async () => {
  let response
  const { requestPage } = await loadModule('../src/http/request.ts', {
    '~/http': { default: { get: async () => response } },
  })
  const request = () => requestPage({ url: '/list', method: 'get' })
  for (const invalid of [
    { data: { records: [], totalCount: 0 } },
    { data: {}, dataCount: 0 },
    { data: [] },
    ...[null, '0', -1, 0.5, NaN].map((dataCount) => ({ data: [], dataCount })),
  ]) {
    response = invalid
    await assert.rejects(request(), /分页响应格式不正确/)
  }
  response = { code: '0', msg: 'ok', data: [], dataCount: 0, traceId: 'test' }
  assert.deepEqual(await request(), response)
})

test('批量删除后直接跳到最后一页，补查失败可以在该页重试', async (t) => {
  const params = { page: 8, limit: 20 }
  const { state, requests } = mountPagedList(t, params)
  const pending = state.loadData()
  requests[0].resolve({ data: [], dataCount: 40 })
  await vue.nextTick()
  assert.equal(params.page, 2)
  assert.equal(state.loading.value, true)
  requests[1].reject(new Error('补查失败'))
  await assert.rejects(pending, /补查失败/)
  assert.equal(state.loading.value, false)
  const retry = state.loadData()
  requests[2].resolve({ data: [{ id: 40 }], dataCount: 40 })
  await retry
  assert.equal(state.total.value, 40)
  assert.deepEqual(state.pageData.value, [{ id: 40 }])
})

test('删除全部记录后回到第一页且不再补查', async (t) => {
  const params = { page: 4, limit: 10 }
  const { state, requests } = mountPagedList(t, params)
  const pending = state.loadData()
  requests[0].resolve({ data: [], dataCount: 0 })
  await pending
  assert.equal(params.page, 1)
  assert.equal(requests.length, 1)
  assert.equal(state.total.value, 0)
})

test('过期请求的空页不改写当前页码或触发补查', async (t) => {
  const params = { page: 4, limit: 10 }
  const { state, requests } = mountPagedList(t, params)
  const previous = state.loadData()
  params.page = 5
  const current = state.loadData()
  requests[0].resolve({ data: [], dataCount: 5 })
  await previous
  assert.equal(params.page, 5)
  assert.equal(requests.length, 2)
  requests[1].resolve({ data: [{ id: 41 }], dataCount: 41 })
  await current
  assert.equal(state.total.value, 41)
})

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

test('页面首次请求失败时隐藏空列表，重试成功才显示空列表', async (t) => {
  const { state, requests } = mountPagedList(t)
  const failed = state.reload()
  requests[0].reject(new Error('读取失败'))
  await failed
  assert.equal(state.loadError.value, '读取失败')
  assert.equal(state.showList.value, false)
  const retry = state.reload()
  requests[1].resolve({ data: [], dataCount: 0 })
  await retry
  assert.equal(state.loadError.value, '')
  assert.equal(state.showList.value, true)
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
    '~/utils/pagination': pagination,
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
