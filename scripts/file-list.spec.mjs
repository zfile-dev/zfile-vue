import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mount, flushPromises } from '@vue/test-utils'
import { h, ref, nextTick } from 'vue'
import useFileSelect, { mergeFileSelection } from '~/composables/file/useFileSelect'
import useFileDataStore from '~/stores/file-data'
import useThumbnailLoader from '~/composables/file/useThumbnailLoader'

const config = vi.hoisted(() => ({ maxShowSize: 2 }))
vi.mock('~/stores/storage-config', () => ({ default: () => ({ globalConfig: config }) }))
vi.mock('~/composables/file/useFileLoading', () => ({
  default: () => ({ isNavigationTarget: () => false }),
}))
vi.mock('~/utils', () => import('~/utils/models/file'))

const file = (name, path = '/') => ({ name, path, type: 'FILE' })
const selection = useFileSelect()
beforeEach(() => {
  setActivePinia(createPinia())
  vi.stubGlobal('constant', {
    getFileIconName: (suffix) => (suffix === 'jpg' ? 'image' : null),
    previewFileType: ['image', 'office'],
    fileTypeMap: { image: ['jpg'], office: ['docx'] },
    previewerConfig: {
      image: { key: 'image', priority: 100 },
      office: { key: 'office', priority: 80 },
    },
  })
})
afterEach(() => {
  selection.clearSelection()
  vi.useRealTimers()
  delete config.onlyOfficeUrl
})

it('全选、切换视图和 Shift 连选按类型、路径和名称识别行，跳过返回行和挂载入口', () => {
  const a = file('a')
  const b = file('a', '/other')
  const dir = { ...a, type: 'FOLDER' }
  const root = { type: 'ROOT', name: '挂载点', path: 'child' }
  const items = ref([{ type: 'BACK' }, a, root, b, dir])
  const dispose = selection.registerActiveView({ type: 'table', selectableItems: items })
  selection.toggleRowSelection(a)
  selection.rangeSelect(dir)
  expect(selection.selectRows.value).toEqual([a, b, dir])
  expect(selection.isSelected({ ...b })).toBe(true)
  selection.toggleRowSelection({ ...b })
  expect(selection.isSelected(b)).toBe(false)
  expect(selection.isSelected(dir)).toBe(true)
  expect(mergeFileSelection([a], [{ ...a }, b, dir])).toEqual([a, b, dir])
  selection.toggleAllSelection()
  expect(selection.selectRows.value).toEqual([a, b, dir])
  selection.toggleAllSelection()
  expect(selection.selectRows.value).toEqual([])
  selection.selectRowsChange([a, b, dir])
  selection.retainVisibleSelection([a, b])
  expect(selection.selectRows.value).toEqual([a, b])
  dispose()
  const unregister = selection.registerActiveView({
    type: 'card',
    selectableItems: [{ ...b }, dir],
  })
  expect(selection.selectRows.value).toEqual([b])
  unregister()
})

it('搜索追加只处理新结果，保留已加载范围和已有文件状态', () => {
  const store = useFileDataStore()
  store.updateFileList([file('a.jpg'), file('b.jpg'), file('c.jpg')])
  store.updateLoadFileSize(3)
  const original = store.fileListSource[0]
  const previewers = original.availablePreviewers
  original.favorited = true
  store.appendFileList([file('d.jpg'), file('e.jpg')])
  expect(store.fileListSource).toHaveLength(5)
  expect(store.fileList).toHaveLength(3)
  expect(store.hasLoadedMore).toBe(true)
  expect(store.fileListSource[0].availablePreviewers).toBe(previewers)
  expect(store.fileListSource[0].favorited).toBe(true)
  expect(store.fileListSource[4].fileType).toBe('image')
  store.updateFileList([])
  store.appendFileList([file('new.jpg')])
  expect(store.fileList.map((item) => item.name)).toEqual(['new.jpg'])
})

it('同后缀复用匹配结果，保留独立图标、展示名、禁用预览标记和新配置', () => {
  const store = useFileDataStore()
  store.updateFileList([
    { ...file('x'), displayName: 'cover.JPG', icon: 'custom' },
    file('a.jpg'),
    { ...file('b.jpg'), preview: null },
    file('doc.docx'),
  ])
  const [first, second, disabled, office] = store.fileListSource
  expect(first.icon).toBe('custom')
  expect(first.fileType).toBe('image')
  expect(second.icon).toBe('image')
  expect(second.availablePreviewers).toBe(first.availablePreviewers)
  expect(disabled.preview).toBeNull()
  expect(disabled.availablePreviewers).toBeUndefined()
  expect(office.preview).toBe(false)
  config.onlyOfficeUrl = 'https://example.invalid'
  store.updateFileList([file('doc.docx')])
  expect(store.fileListSource[0].fileType).toBe('office')
})

it('缩略图连续失败后暂时跳过该地址，冷却后再次进入可以加载', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  let visible
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb) {
        visible = cb
      }
      observe() {}
      unobserve() {}
    }
  )
  const src = ref('/demo.jpg')
  let loader
  const wrapper = mount({
    setup() {
      const image = ref(null)
      loader = useThumbnailLoader(image, image, src)
      return () => h('img', { ref: image })
    },
  })
  try {
    await nextTick()
    visible([{ target: wrapper.element, isIntersecting: true }])
    await flushPromises()
    loader.handleError()
    await vi.advanceTimersByTimeAsync(5000)
    loader.handleError()
    expect(loader.failed.value).toBe(true)
    src.value = null
    await nextTick()
    src.value = '/demo.jpg'
    await nextTick()
    expect(loader.failed.value).toBe(true)
    await vi.advanceTimersByTimeAsync(60000)
    src.value = null
    await nextTick()
    src.value = '/demo.jpg'
    await flushPromises()
    expect(loader.failed.value).toBe(false)
    expect(wrapper.attributes('src')).toBe('/demo.jpg')
    loader.handleLoad()
  } finally {
    wrapper.unmount()
  }
})
