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
const navigation = await loadModule('../src/utils/pdf-navigation.ts')
const { resolvePdfDestination, readPdfOutline } = navigation
const { default: usePdfOutline } = await loadModule('../src/composables/file/usePdfOutline.ts', {
  '~/utils/pdf-navigation': navigation,
})
const deferred = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}
const node = (title, dest, items = []) => ({ title, dest, items })

for (const [mode, coordinates, expectedTop] of [
  ['XYZ', [0, 420, null], 420],
  ['FitH', [320], 320],
  ['FitBH', [200], 200],
  ['FitR', [10, 20, 300, 500], 500],
  ['Fit', [], null],
  ['XYZ', [null, null, null], null],
]) {
  test(`${mode} 目录目标转换为一基页码并保留纵向位置 ${expectedTop}`, async () => {
    const target = await resolvePdfDestination({ numPages: 8 }, [2, { name: mode }, ...coordinates])
    assert.deepEqual(target, { pageNumber: 3, top: expectedTop })
  })
}

test('命名目标先解析名称，再将 PDF 页面引用转换为页码', async () => {
  const calls = []
  const document = {
    numPages: 8,
    async getDestination(name) {
      calls.push(name)
      return [{ num: 12, gen: 0 }, { name: 'Fit' }]
    },
    async getPageIndex(ref) {
      calls.push(ref)
      return 5
    },
  }
  assert.deepEqual(await resolvePdfDestination(document, 'chapter-two'), {
    pageNumber: 6,
    top: null,
  })
  assert.deepEqual(calls, ['chapter-two', { num: 12, gen: 0 }])
})
for (const dest of [
  null,
  [],
  [-1, { name: 'Fit' }],
  [8, { name: 'Fit' }],
  [1.5, { name: 'Fit' }],
]) {
  test(`拒绝无效目录目标 ${JSON.stringify(dest)}`, async () => {
    await assert.rejects(resolvePdfDestination({ numPages: 8 }, dest), /目录目标/)
  })
}

test('目录按文档顺序展开，保留嵌套关系与结构标题', async () => {
  const entries = await readPdfOutline({
    numPages: 8,
    async getOutline() {
      return [
        node(
          '开始',
          [0, { name: 'Fit' }],
          [node('存储', [2, { name: 'FitH' }, 400], [node('权限', [3, { name: 'Fit' }])])]
        ),
        node('附录', null),
      ]
    },
  })
  assert.deepEqual(
    entries.map(({ id, depth, ancestors, hasChildren, target }) => ({
      id,
      depth,
      ancestors,
      hasChildren,
      target,
    })),
    [
      { id: '0', depth: 0, ancestors: [], hasChildren: true, target: { pageNumber: 1, top: null } },
      {
        id: '0/0',
        depth: 1,
        ancestors: ['0'],
        hasChildren: true,
        target: { pageNumber: 3, top: 400 },
      },
      {
        id: '0/0/0',
        depth: 2,
        ancestors: ['0', '0/0'],
        hasChildren: false,
        target: { pageNumber: 4, top: null },
      },
      { id: '1', depth: 0, ancestors: [], hasChildren: false, target: null },
    ]
  )
})

test('没有内置书签时返回空目录', async () => {
  assert.deepEqual(
    await readPdfOutline({
      async getOutline() {
        return null
      },
    }),
    []
  )
})

test('目标读取失败保留原始原因，不返回残缺目录', async () => {
  const cause = new Error('对象引用不存在')
  await assert.rejects(
    readPdfOutline({
      numPages: 8,
      async getOutline() {
        return [node('坏目标', 'missing')]
      },
      async getDestination() {
        throw cause
      },
    }),
    (error) => error === cause
  )
})

for (const oldFails of [false, true]) {
  test(`切换文档后旧目录${oldFails ? '失败' : '成功'}不覆盖当前目录`, async (t) => {
    const first = deferred()
    const second = deferred()
    const document = vue.shallowRef(null)
    const scope = vue.effectScope()
    t.after(() => scope.stop())
    const state = scope.run(() => usePdfOutline(document))
    document.value = { numPages: 8, getOutline: () => first.promise }
    document.value = { numPages: 8, getOutline: () => second.promise }
    second.resolve([node('新文档', [4, { name: 'Fit' }])])
    await new Promise(setImmediate)
    if (oldFails) first.reject(new Error('旧请求失败'))
    else first.resolve([node('旧文档', [1, { name: 'Fit' }])])
    await new Promise(setImmediate)
    assert.equal(state.entries.value[0].target.pageNumber, 5)
    assert.equal(state.entries.value[0].title, '新文档')
    assert.equal(state.loading.value, false)
    assert.equal(state.error.value, false)
  })
}

test('目录加载失败可以重试，销毁后迟到结果不回写', async (t) => {
  const document = vue.shallowRef(null)
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const state = scope.run(() => usePdfOutline(document))
  const first = deferred()
  document.value = { numPages: 8, getOutline: () => first.promise }
  first.reject(new Error('读取目录失败'))
  await new Promise(setImmediate)
  assert.equal(state.error.value, true)
  const retry = deferred()
  document.value.getOutline = () => retry.promise
  const task = state.reload()
  retry.resolve([node('目录', [1, { name: 'Fit' }])])
  await task
  assert.equal(state.error.value, false)
  assert.equal(state.entries.value[0].target.pageNumber, 2)
  const late = deferred()
  document.value.getOutline = () => late.promise
  const pending = state.reload()
  scope.stop()
  late.resolve([node('迟到', [3, { name: 'Fit' }])])
  await pending
  assert.deepEqual(state.entries.value, [])
})

const { default: usePdfPageNavigation } = await loadModule(
  '../src/composables/file/usePdfPageNavigation.ts'
)
const mountNavigation = (t, pdfDocument = { numPages: 8 }) => {
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const scroll = { scrollTop: 0, getBoundingClientRect: () => ({ top: 0, height: 600 }) }
  const elements = Array.from({ length: 8 }, (_, index) => ({
    clientHeight: 1000,
    dataset: { pageWrapper: String(index + 1) },
    getBoundingClientRect: () => ({
      top: index * 1016 + 16 - scroll.scrollTop,
      bottom: index * 1016 + 1016 - scroll.scrollTop,
    }),
  }))
  const options = {
    document: vue.shallowRef(pdfDocument),
    scrollContainer: vue.shallowRef(scroll),
    canvasContainer: vue.shallowRef({
      querySelectorAll: () => elements,
      querySelector: (selector) => elements[Number(selector.match(/"(\d+)"/)[1]) - 1],
    }),
    showAllPages: vue.ref(true),
    page: vue.ref(undefined),
    tempPage: vue.ref(1),
    pageCount: vue.ref(8),
    isLoading: vue.ref(false),
    pageAspectRatios: vue.shallowRef([]),
  }
  return { options, scroll, state: scope.run(() => usePdfPageNavigation(options)), scope }
}

test('切换连续与单页保持正在阅读的页面，单页状态不参与连续渲染', async (t) => {
  const { options, state, scroll } = mountNavigation(t)
  await state.navigate({ pageNumber: 3, top: null })
  assert.equal(scroll.scrollTop, 2032)
  assert.equal(options.page.value, undefined)
  options.showAllPages.value = false
  await new Promise(setImmediate)
  assert.equal(options.page.value, 3)
  assert.equal(state.currentPage.value, 3)
  await state.navigate({ pageNumber: 6, top: null })
  options.showAllPages.value = true
  await new Promise(setImmediate)
  assert.equal(state.currentPage.value, 6)
  assert.equal(options.page.value, undefined)
  assert.equal(scroll.scrollTop, 5080)
})

test('补齐混排页面尺寸时保持当前页内的阅读位置', async (t) => {
  const { options, scroll, state } = mountNavigation(t)
  const target = options.canvasContainer.value.querySelector('[data-page-wrapper="3"]')
  target.isConnected = true
  scroll.scrollTop = 2048 + 250
  const stop = vue.watch(
    options.pageAspectRatios,
    () => {
      target.clientHeight = 800
      target.getBoundingClientRect = () => ({
        top: 2248 - scroll.scrollTop,
        bottom: 3048 - scroll.scrollTop,
      })
    },
    { flush: 'post' }
  )
  t.after(stop)
  options.pageAspectRatios.value = ['1 / 1', '1 / 1', '5 / 4']
  await new Promise(setImmediate)
  assert.equal(state.currentPage.value, 3)
  assert.equal(scroll.scrollTop, 2248 + 200)
})

test('目录页面坐标转换后定位到正文中的目标位置', async (t) => {
  const { state, scroll } = mountNavigation(t, {
    getPage: async () => ({
      getViewport: () => ({ height: 800, convertToViewportPoint: (_x, y) => [0, 800 - y] }),
    }),
  })
  await state.navigate({ pageNumber: 3, top: 600 })
  assert.equal(scroll.scrollTop, 2282)
})

test('较早的目录定位晚完成时不覆盖最新跳转', async (t) => {
  const first = deferred()
  const { state, scroll } = mountNavigation(t, { getPage: () => first.promise })
  const old = state.navigate({ pageNumber: 2, top: 600 })
  await state.navigate({ pageNumber: 6, top: null })
  first.resolve({ getViewport: () => ({ height: 800, convertToViewportPoint: () => [0, 200] }) })
  await old
  assert.equal(scroll.scrollTop, 5080)
  assert.equal(state.currentPage.value, 6)
})

test('文档关闭后定位任务失败不会报到下一份文档', async (t) => {
  const request = deferred()
  const { state, options, scroll } = mountNavigation(t, { getPage: () => request.promise })
  const pending = state.navigate({ pageNumber: 3, top: 600 })
  options.document.value = null
  request.reject(new Error('文档已销毁'))
  await pending
  assert.equal(scroll.scrollTop, 0)
  assert.equal(state.currentPage.value, 1)
})

test('最后一页不足一屏时，滚动到底部仍高亮最后一页', async (t) => {
  const callbacks = []
  const originalFrame = globalThis.requestAnimationFrame
  const originalCancel = globalThis.cancelAnimationFrame
  globalThis.requestAnimationFrame = (callback) => {
    callbacks.push(callback)
    return callbacks.length
  }
  globalThis.cancelAnimationFrame = () => {}
  const { state, scroll } = mountNavigation(t)
  t.after(() => {
    if (originalFrame) globalThis.requestAnimationFrame = originalFrame
    else delete globalThis.requestAnimationFrame
    if (originalCancel) globalThis.cancelAnimationFrame = originalCancel
    else delete globalThis.cancelAnimationFrame
  })
  scroll.clientHeight = 600
  scroll.scrollHeight = 7428
  scroll.scrollTop = 6828
  state.onScroll()
  callbacks.shift()(0)
  assert.equal(state.currentPage.value, 8)
})
