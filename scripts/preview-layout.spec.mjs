import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { registerModalLayer } from '~/composables/useModalLayer'
import { previewFullscreenKey } from '~/composables/file/usePreviewPage'

const activeIndex = ref(0)
const complete = vi.fn()
vi.mock('~/composables/file/useImagePreviewDialog', () => ({
  default: () => ({
    activeIndex,
    currentImage: ref({ name: 'sample.jpg' }),
    urlList: ref(['sample.jpg', 'second.jpg']),
    imageError: ref(''),
    completeCurrentImageRequest: complete,
  }),
}))
const config = {
  globalConfig: { layout: 'card', mobileLayout: 'center' },
  userPermission: { download: true },
  isSharePreview: false,
}
const closeMenu = vi.fn()
const download = vi.fn()
const shareDownload = vi.fn()
vi.mock('~/utils', () => ({
  concatPath: (a, b) => a + '/' + b,
  getFileIconName: () => 'text',
  fileSizeFormat: (n) => n + ' B',
  isMobile: ref(false),
  copyToClipboard: vi.fn(),
}))
vi.mock('~/components/SiteFileIcon.vue', () => ({ default: { template: '<span />' } }))
vi.mock('~/stores/storage-config', () => ({ default: () => config }))
vi.mock('~/stores/global-config', () => ({
  default: () => ({ zfileConfig: { imagePreview: { enableDownload: false } } }),
}))
vi.mock('~/composables/file/file-operator/useFileDownload', () => ({
  default: () => ({ downloadSingleFile: download }),
}))
vi.mock('~/composables/file/useShareActions', () => ({
  default: () => ({ downloadFile: shareDownload }),
}))
vi.mock('~/composables/file/useMarkdownResourceContext', () => ({ default: () => () => undefined }))
const { default: Frame } = await import('~/components/file/preview/PreviewPageFrame.vue')
const stubs = {
  'i-lucide-arrow-left': true,
  'i-lucide-download': true,
  'i-lucide-maximize': true,
  'i-lucide-minimize': true,
  'i-lucide-ellipsis': true,
  'i-lucide-chevron-down': true,
  'i-lucide-link': true,
  'el-popover': { template: '<slot name="reference" />', methods: { hide() {} } },
  'el-dropdown': {
    template: `<div @click="$emit('visible-change', true)"><slot /><slot name="dropdown" /></div>`,
    methods: {
      handleClose() {
        closeMenu()
        this.$emit('visible-change', false)
      },
    },
  },
  'el-dropdown-menu': { template: '<div><slot /></div>' },
  'el-dropdown-item': { template: '<button><slot /></button>' },
}
vi.mock('~/components/file/preview/TextViewerDialog.vue', () => ({
  __esModule: true,
  default: defineComponent({
    setup: () => () => h('section', [h('input')]),
  }),
}))

const { default: PageViewer } = await import('~/components/file/preview/PageViewer.vue')
const { default: ImagePageCanvas } = await import('~/components/file/preview/ImagePageCanvas.vue')

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/files', component: {} }],
})
beforeEach(() => {
  vi.stubGlobal('useRoute', () => router.currentRoute.value)
  vi.stubGlobal('useRouter', () => router)
  vi.stubGlobal('useStorage', (_, value) => ref(value))
})
afterEach(() => {
  vi.clearAllMocks()
})

it('全屏只改变当前布局，返回时清除状态，保留打开的文件和地址', async () => {
  await router.push('/files?preview=sample.txt')
  const fullscreen = ref(false)
  const props = { viewer: 'text', file: { name: 'sample.txt', type: 'FILE', url: '/resource' } }
  const viewer = mount(Frame, {
    props,
    slots: { default: () => h(PageViewer, props) },
    global: { stubs, provide: { [previewFullscreenKey]: fullscreen } },
  })
  await flushPromises()
  const input = viewer.get('input')
  await input.setValue('draft')
  expect(viewer.get('section').classes()).toContain('zf-file-index__lane--card')
  const toggle = viewer.get('[aria-label="全屏预览"]')
  await toggle.trigger('click')
  expect(fullscreen.value).toBe(true)
  expect(toggle.attributes('aria-label')).toBe('退出全屏')
  expect(viewer.get('section').classes()).not.toContain('zf-file-index__lane--card')
  const escape = () =>
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
  await viewer.get('[aria-label="下载文件"]').trigger('click')
  escape()
  expect(closeMenu).toHaveBeenCalledOnce()
  expect(fullscreen.value).toBe(true)
  const closePanel = vi.fn()
  const release = registerModalLayer({ source: 'panel', onEscape: closePanel })
  try {
    escape()
    expect(closePanel).toHaveBeenCalledOnce()
    expect(fullscreen.value).toBe(true)
  } finally {
    release()
  }
  escape()
  await nextTick()
  expect(fullscreen.value).toBe(false)
  expect(toggle.attributes('aria-label')).toBe('全屏预览')
  expect(viewer.get('input').element.value).toBe('draft')
  expect(router.currentRoute.value.fullPath).toBe('/files?preview=sample.txt')
  escape()
  expect(viewer.emitted('back')).toHaveLength(1)
  await toggle.trigger('click')
  viewer.unmount()
  expect(fullscreen.value).toBe(false)
})

it('独立图片画布限制在页面内，支持缩放和循环切换，换图后重置缩放', async () => {
  const canvas = mount(ImagePageCanvas, {
    slots: {
      toolbar: ({ next, prev }) => [
        h('button', { onClick: prev }, '上一张'),
        h('button', { onClick: next }, '下一张'),
      ],
    },
    attachTo: document.body,
  })
  const picture = canvas.get('img')
  await picture.trigger('load')
  expect(complete).toHaveBeenCalledWith('sample.jpg', true)
  await picture.trigger('dblclick')
  expect(canvas.emitted('scale')).toEqual([[2]])
  await canvas.findAll('button')[0].trigger('click')
  expect(canvas.emitted('switch')).toEqual([[1]])
  activeIndex.value = 1
  await nextTick()
  expect(canvas.get('img').attributes('src')).toBe('second.jpg')
  expect(canvas.emitted('scale').at(-1)).toEqual([1])
  await canvas.findAll('button')[1].trigger('click')
  expect(canvas.emitted('switch').at(-1)).toEqual([0])
  canvas.unmount()
})

it('标题和下载使用切换后的文件，分享下载及图片禁用下载沿用已有规则', async () => {
  const wrapper = mount(Frame, {
    props: { viewer: 'video', file: { name: 'a.mp4', url: '/a' } },
    global: { stubs, provide: { [previewFullscreenKey]: ref(false) } },
  })
  const file = { name: 'b.mp4', size: 23, url: '/b' }
  await wrapper.setProps({ file })
  expect(wrapper.get('h1').text()).toBe(file.name)
  expect(wrapper.text()).toContain('23 B')
  const direct = wrapper.findAll('button').find((item) => item.text() === '直接下载')
  await direct.trigger('click')
  expect(download).toHaveBeenCalledExactlyOnceWith(file)
  config.isSharePreview = true
  await direct.trigger('click')
  expect(shareDownload).toHaveBeenCalledExactlyOnceWith(file)
  config.isSharePreview = false
  await wrapper.setProps({ viewer: 'image' })
  expect(wrapper.find('[aria-label="下载文件"]').exists()).toBe(false)
  wrapper.unmount()
})
