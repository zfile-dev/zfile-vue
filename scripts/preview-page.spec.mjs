import { beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { effectScope, nextTick, reactive, ref } from 'vue'
import { constant } from '~/constant'
import usePreviewReturn from '~/composables/file/usePreviewReturn'
import { createMemoryHistory, createRouter } from 'vue-router'
import { deferred } from './deferred.mjs'
import { bindDeferredUrls } from '~/composables/file/deferredUrls'
import {
  directoryLocation,
  isPreviewPage,
  previewLocation,
  resolvePageFile,
} from '~/utils/preview-page'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/:storageKey/:fullpath(.*)*', component: {} },
    { path: '/share/:shareKey', component: {} },
  ],
})
const config = reactive({ folderConfig: { permission: { preview: true } }, globalConfig: {} })
const store = reactive({ updateCurrentClickRow: vi.fn(), fileListSource: [] })
const report = vi.fn()
const route = reactive({ params: { storageKey: 'docs' }, path: '/docs', query: {} })
const preferences = ref({ interaction: {} })
vi.mock('~/utils', () => ({ strIsEmpty: (str) => !str }))
vi.mock('~/utils/models/window', () => ({ isMobile: ref(false), touchNavigation: ref(false) }))
vi.mock('~/composables/header/useSetting', () => ({
  default: () => ({ zfileSettingCache: preferences }),
}))
vi.mock('~/stores/storage-config', () => ({ default: () => config }))
vi.mock('~/stores/file-data', () => ({ default: () => store }))
vi.mock('~/composables/file/useFilePreview', () => ({
  default: () => ({ reportPreviewLog: report }),
}))
vi.mock('~/components/file/preview/PreviewPageFrame.vue', () => ({
  default: {
    name: 'PreviewPageFrame',
    props: ['file'],
    emits: ['back'],
    template: '<div><button aria-label="返回目录" @click="$emit(\'back\')" /><slot /></div>',
  },
}))
vi.mock('~/components/file/preview/PageViewer.vue', () => ({
  default: {
    props: ['file', 'viewer'],
    emits: ['switch', 'back'],
    template: "<button @click=\"$emit('switch', 'b.txt')\">{{file.name}}</button>",
  },
}))
vi.mock('~/components/file/preview/PreviewErrorState.vue', () => ({
  default: {
    props: ['title'],
    template: '<div role="alert">{{title}}<slot name="actions" /></div>',
  },
}))
const { default: FilePreviewPage } = await import('~/components/file/preview/FilePreviewPage.vue')
const { default: useInteraction } = await import('~/composables/file/useFileInteractionConfig')
const entry = (name) => ({
  name,
  type: 'FILE',
  fileType: 'text',
  preview: true,
  availablePreviewers: [{ key: 'text' }],
})
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('constant', constant)
  vi.stubGlobal('useRoute', () => route)
  vi.stubGlobal('useRouter', () => router)
  route.query = { preview: 'a.txt' }
  config.folderConfig.permission.preview = true
  store.fileListSource = [entry('a.txt'), entry('b.txt')]
})
const render = (props = {}) =>
  mount(FilePreviewPage, {
    props: { ready: true, pending: false, ...props },
    global: { stubs: { 'el-button': { template: '<button><slot /></button>' } } },
  })

it('弹窗是默认方式，个人偏好可覆盖站点设置或恢复跟随', () => {
  const { effective, setOverride, clearOverride } = useInteraction()
  expect(effective.value.previewMode).toBe('dialog')
  config.globalConfig.standalonePreview = true
  expect(effective.value.previewMode).toBe('page')
  setOverride('previewMode', 'dialog')
  expect(effective.value.previewMode).toBe('dialog')
  clearOverride('previewMode')
  expect(effective.value.previewMode).toBe('page')
})

it('搜索结果使用文件所在目录，特殊字符经过浏览器和路由后仍精确定位', () => {
  const folder = '/目录 + # & % ?/二级'
  const name = ' 你好 + # & % ? =.txt'
  const link = previewLocation(router.resolve('/docs?locate=old'), name, folder)
  const url = new URL(router.resolve(link).href, 'https://example.org')
  const reopened = router.resolve(url.pathname + url.search)
  expect(isPreviewPage(reopened)).toBe(true)
  expect(reopened.params.fullpath).toEqual(folder.slice(1).split('/'))
  expect(reopened.query).toEqual({ preview: name })
  expect(resolvePageFile(reopened, [entry(name)], true).file.name).toBe(name)
  expect(isPreviewPage(router.resolve(directoryLocation(reopened)))).toBe(false)
})

it('分享只携带相对目录和预览目标，不把密码、签名或下载地址写入链接', () => {
  const share = router.resolve('/share/demo?pwd=example&path=/images&url=old&sign=expired')
  const link = router.resolve(previewLocation(share, 'test.png', '/private', 'image'))
  expect(link.path).toBe('/share/demo')
  expect(link.query).toEqual({ path: '/images', preview: 'test.png', viewer: 'image' })
  expect(directoryLocation(link)).toEqual({ path: '/share/demo', query: { path: '/images' } })
})

it('仅读取已授权目录中匹配的文件和可用预览器', () => {
  const file = entry('a.txt')
  file.availablePreviewers.push({ key: 'kkfileview' })
  expect(resolvePageFile(route, [file], false).file).toBeUndefined()
  expect(resolvePageFile(route, [{ ...file, type: 'FOLDER' }], true).file).toBeUndefined()
  route.query.viewer = 'kkfileview'
  expect(resolvePageFile(route, [file], true).key).toBe('kkfileview')
  route.query.viewer = 'video'
  expect(resolvePageFile(route, [file], true).file).toBeUndefined()
  route.query = { preview: ['a.txt', 'b.txt'] }
  expect(resolvePageFile(route, [file], true).file).toBeUndefined()
})

it('权限确认之前不解析链接，过期响应不能替换新文件或重复上报', async () => {
  const first = deferred()
  const load = vi
    .fn()
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce([{ name: 'b.txt', url: '/new' }])
  bindDeferredUrls(store.fileListSource, load)
  const wrapper = render({ pending: true, ready: false })
  await flushPromises()
  expect(load).not.toHaveBeenCalled()
  await wrapper.setProps({ pending: false, ready: true })
  expect(load.mock.calls[0][0]).toEqual(['a.txt'])
  route.query.preview = 'b.txt'
  await flushPromises()
  expect(load.mock.calls[0][1].aborted).toBe(true)
  first.resolve([{ name: 'a.txt', url: '/old' }])
  await flushPromises()
  expect(wrapper.text()).toBe('b.txt')
  expect(store.updateCurrentClickRow).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ url: '/new' })
  )
  expect(report).toHaveBeenCalledOnce()
  wrapper.unmount()
})

it('没有预览权限时不解析下载地址或记录预览，重试可恢复', async () => {
  const load = vi.fn().mockResolvedValue([{ name: 'a.txt', url: '/new' }])
  bindDeferredUrls(store.fileListSource, load)
  config.folderConfig.permission.preview = false
  const wrapper = render()
  expect(wrapper.get('[role=alert]').text()).toContain('权限')
  await wrapper.get('[role=alert] button').trigger('click')
  expect(wrapper.emitted('retry')).toHaveLength(1)
  expect(load).not.toHaveBeenCalled()
  expect(report).not.toHaveBeenCalled()
  config.folderConfig.permission.preview = true
  await flushPromises()
  expect(wrapper.text()).toBe('a.txt')
  wrapper.unmount()
})

it('预览地址被拒绝时提示权限不足，重试后恢复预览', async () => {
  const load = vi
    .fn()
    .mockRejectedValueOnce({ response: { status: 403 } })
    .mockResolvedValueOnce([{ name: 'a.txt', url: '/new' }])
  bindDeferredUrls(store.fileListSource, load)
  const wrapper = render()
  await flushPromises()
  expect(wrapper.get('[role=alert]').text()).toContain('没有预览此文件的权限')
  expect(report).not.toHaveBeenCalled()
  await wrapper.get('[role=alert] button').trigger('click')
  expect(wrapper.emitted('retry')).toHaveLength(1)
  await wrapper.setProps({ pending: true })
  await wrapper.setProps({ pending: false })
  await flushPromises()
  expect(wrapper.text()).toBe('a.txt')
  wrapper.unmount()
})

it('不支持预览时保留文件信息，只有下载获准时才加载下载地址', async () => {
  store.fileListSource[0].preview = false
  const load = vi.fn().mockResolvedValue([{ name: 'a.txt', url: '/download' }])
  bindDeferredUrls(store.fileListSource, load)
  const wrapper = render()
  const frame = wrapper.getComponent({ name: 'PreviewPageFrame' })
  expect(frame.props('file').name).toBe('a.txt')
  expect(load).not.toHaveBeenCalled()
  config.folderConfig.permission.download = true
  await wrapper.setProps({ pending: true })
  await wrapper.setProps({ pending: false })
  await flushPromises()
  expect(frame.props('file').url).toBe('/download')
  expect(report).not.toHaveBeenCalled()
  wrapper.unmount()
  config.folderConfig.permission.download = false
})

it('跨目录预览返回搜索页，等待目录就绪后恢复结果和滚动位置', async () => {
  const scope = effectScope()
  const body = ref(document.createElement('div'))
  body.value.className = 'el-main'
  body.value.scrollTop = 240
  const ready = ref(true)
  const search = { showSearchResult: ref(true), restoreSearch: vi.fn() }
  const previous = history.state
  vi.stubGlobal('requestAnimationFrame', (fn) => fn())
  try {
    await router.push('/docs')
    history.replaceState({ back: '/docs' }, '')
    const returning = scope.run(() => usePreviewReturn(body, ready, search))
    await router.push('/docs/photos?preview=sample.png')
    expect(returning.value).toBe(true)
    body.value = undefined
    await nextTick()
    ready.value = false
    await router.push('/docs')
    body.value = document.createElement('div')
    body.value.className = 'el-main'
    await nextTick()
    expect(search.restoreSearch).not.toHaveBeenCalled()
    ready.value = true
    await flushPromises()
    expect(search.restoreSearch).toHaveBeenCalledOnce()
    expect(body.value.scrollTop).toBe(240)
    expect(returning.value).toBe(false)
  } finally {
    history.replaceState(previous, '')
    scope.stop()
  }
})
