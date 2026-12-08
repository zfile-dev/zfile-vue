import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import test from 'node:test'
import ts from 'typescript'
import { ref } from 'vue'

const createPreview = async (pathname, shareKey) => {
  const source = await readFile(
    new URL('../src/composables/file/useFilePreview.ts', import.meta.url),
    'utf8'
  )
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const calls = []
  const dependencies = {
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
  for (const name of ['global-config', 'storage-config', 'file-data'])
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
  const exports = {}
  vm.runInNewContext(outputText, {
    exports,
    window: { location: { pathname } },
    console,
    require: (name) => {
      assert.ok(name in dependencies, `未配置依赖：${name}`)
      return dependencies[name]
    },
  })
  return { preview: exports.default(), calls }
}

for (const shareKey of ['qa-share', ['qa-share']]) {
  test(`分享预览上报包含当前分享的存储源和分享标识（${typeof shareKey}）`, async () => {
    const { preview, calls } = await createPreview('/share/qa-share', shareKey)
    preview.reportPreviewLog({ path: '/images', name: 'sample.png' })
    assert.deepEqual(calls, [['local-source', 'qa-share', '/images/sample.png']])
  })
}

test('主站预览上报存储源，不带分享标识', async () => {
  const { preview, calls } = await createPreview('/local-source/images', undefined)
  preview.reportPreviewLog({ path: '/images', name: 'sample.png' })
  assert.deepEqual(calls, [['local-source', undefined, '/images/sample.png']])
})
