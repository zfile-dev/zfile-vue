import { loadModule } from './test-module.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { ref } from 'vue'

const createPreview = async (pathname, shareKey, previewMode = 'dialog') => {
  const navigations = []
  const calls = []
  const dependencies = {
    '~/utils/preview-page': loadModule('utils/preview-page.ts', { '~/utils/models/path': {} }),
    './useFileInteractionConfig': { default: () => ({ effective: ref({ previewMode }) }) },
    './deferredUrls': loadModule('composables/file/deferredUrls.ts'),
    '~/utils/models/path': {},
    '~/utils': { concatPath: (dir, name) => `${dir}/${name}` },
    '~/composables/file/useKkFileViewOptions': { default: () => ({}) },
    '~/composables/file/useMarkdownResourceContext': { default: () => ({}) },
    '~/composables/file/useDownloadLog': {
      default: () => ({ reportPreview: (...args) => calls.push(args) }),
    },
    '~/composables/useRouterData': {
      default: () => ({
        storageKey: ref('local-source'),
        routeRef: ref({
          path: pathname,
          params: { shareKey },
          query: { pwd: 'private', path: '/images' },
        }),
        currentPath: ref('/images'),
        routerRef: ref({ push: (target) => navigations.push(target) }),
      }),
    },
  }
  dependencies['~/stores/global-config'] = { default: () => ({}) }
  dependencies['~/stores/storage-config'] = {
    default: () => ({ folderConfig: { permission: { preview: true } } }),
  }
  for (const name of [
    'TextViewer',
    'PdfViewer',
    'VideoPlayer',
    'OfficeViewer',
    'ThreeDPreview',
    'KkFileView',
    'ImagePreview',
  ])
    dependencies[`~/composables/file/use${name}Dialog`] = { default: () => ({ open() {} }) }
  dependencies['~/stores/file-data'] = {
    default: () => ({
      updateCurrentClickRow(row) {
        this.currentClickRow = row
      },
    }),
  }
  const exports = loadModule('composables/file/useFilePreview.ts', dependencies, {
    constant: { previewFileType: ['pdf'] },
    window: { location: { pathname } },
  })
  return { preview: exports.default(), calls, navigations }
}

for (const shareKey of ['qa-share', ['qa-share']]) {
  test(`分享预览上报包含当前分享的存储源和分享标识（${typeof shareKey}）`, async () => {
    const { preview, calls } = await createPreview('/share/qa-share', shareKey)
    preview.openWithPreviewer({ path: '/images', name: 'sample.pdf', url: '/file' }, 'pdf')
    assert.deepEqual(calls, [['local-source', 'qa-share', '/images/sample.pdf']])
  })
}

test('主站预览上报存储源，不带分享标识', async () => {
  const { preview, calls } = await createPreview('/local-source/images', undefined)
  preview.openWithPreviewer({ path: '/images', name: 'sample.pdf', url: '/file' }, 'pdf')
  assert.deepEqual(calls, [['local-source', undefined, '/images/sample.pdf']])
})

test('独立预览仅跳转到分享目录的文件，待页面校验通过再上报', async () => {
  const { preview, calls, navigations } = await createPreview('/share/example', 'example', 'page')
  preview.openWithPreviewer(
    { name: 'test.pdf', fileType: 'pdf', path: '/images', url: '/temporary' },
    'pdf'
  )
  assert.deepEqual(navigations, [
    { path: '/share/example', query: { path: '/images', preview: 'test.pdf' } },
  ])
  assert.deepEqual(calls, [])
})

test('无对应预览器的文件只在独立页模式进入文件详情', async () => {
  const row = { name: 'example.bin', path: '/images' }
  const dialog = await createPreview('/local-source/images', undefined)
  assert.equal(dialog.preview.openPreviewPage(row), false)
  assert.deepEqual(dialog.navigations, [])
  const page = await createPreview('/local-source/images', undefined, 'page')
  assert.equal(page.preview.openPreviewPage(row), true)
  assert.deepEqual(page.navigations, [
    { path: '/local-source/images', query: { preview: 'example.bin' } },
  ])
  assert.deepEqual(page.calls, [])
})
