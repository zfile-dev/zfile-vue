import { loadModule } from './test-module.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { ref } from 'vue'

const createPreview = async (pathname, shareKey) => {
  const calls = []
  const dependencies = {
    './deferredUrls': loadModule('composables/file/deferredUrls.ts'),
    '~/utils/models/path': {},
    '~/utils': { concatPath: (dir, name) => `${dir}/${name}` },
    '~/composables/file/useKkFileViewOptions': { default: () => ({}) },
    '~/composables/file/useMarkdownResourceContext': { default: () => ({}) },
    '~/composables/file/useDownloadLog': {
      default: () => ({ reportPreview: (...args) => calls.push(args) }),
    },
    '~/composables/useRouterData': {
      default: () => ({ storageKey: ref('local-source'), routeRef: ref({ params: { shareKey } }) }),
    },
  }
  for (const name of ['global-config', 'storage-config'])
    dependencies[`~/stores/${name}`] = { default: () => ({}) }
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
    window: { location: { pathname } },
  })
  return { preview: exports.default(), calls }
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
