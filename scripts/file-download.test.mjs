import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const source = await readFile(new URL('../src/utils/download.ts', import.meta.url), 'utf8')
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
})
const { downloadFileUrl } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
)

const setup = (t, clickError) => {
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document
  const opened = []
  const clicked = []
  const attached = new Set()
  globalThis.window = {
    location: { href: 'https://zfile.example/data/', origin: 'https://zfile.example' },
    open: (...args) => opened.push(args),
  }
  globalThis.document = {
    body: { appendChild: (anchor) => attached.add(anchor) },
    createElement: (tag) => {
      assert.equal(tag, 'a')
      const anchor = {
        style: {},
        click() {
          assert.ok(attached.has(anchor))
          if (clickError) throw clickError
          clicked.push({ href: this.href, download: this.download, target: this.target })
        },
        remove: () => attached.delete(anchor),
      }
      return anchor
    },
  }
  t.after(() => {
    globalThis.window = originalWindow
    globalThis.document = originalDocument
  })
  return { opened, clicked, attached }
}

test('同源专用链接通过原生下载触发，保留签名编码及文件名', (t) => {
  const state = setup(t)
  const url = 'https://zfile.example/api/file/redirect/data/a.xlsx?sign=a%2Bb&download=true'
  downloadFileUrl('/preview/a.xlsx', '工作簿.xlsx', url)
  assert.deepEqual(state.clicked, [{ href: url, download: '工作簿.xlsx', target: undefined }])
  assert.deepEqual(state.opened, [])
  assert.equal(state.attached.size, 0)
})

test('分享相对附件链接使用原生下载', (t) => {
  const state = setup(t)
  const url = '/api/share/download/key?path=%2Fa.xlsx&sign=abc&download=true'
  downloadFileUrl('/api/share/download/key?path=%2Fa.xlsx&sign=abc', 'a.xlsx', url)
  assert.equal(state.clicked[0].href, url)
  assert.deepEqual(state.opened, [])
})

test('没有专用链接时，不根据同源 redirect 地址猜测最终响应', (t) => {
  const state = setup(t)
  const url = 'https://zfile.example/api/file/redirect/s3/a.xlsx?sign=abc'
  downloadFileUrl(url, 'a.xlsx', null)
  assert.deepEqual(state.opened, [[url, '_blank']])
  assert.deepEqual(state.clicked, [])
})

test('前后端跨域时仍使用专用附件地址打开新标签页', (t) => {
  const state = setup(t)
  const url = 'https://api.example/pd/data/a.xlsx?signature=abc&download=true'
  downloadFileUrl('https://api.example/pd/data/a.xlsx?signature=abc', 'a.xlsx', url)
  assert.deepEqual(state.opened, [[url, '_blank']])
  assert.deepEqual(state.clicked, [])
})

test('第三方直链保留原始地址与签名', (t) => {
  const state = setup(t)
  const url = 'https://storage.example/a.xlsx?signature=a%2Bb'
  downloadFileUrl(url, 'a.xlsx')
  assert.deepEqual(state.opened, [[url, '_blank']])
  assert.deepEqual(state.clicked, [])
})

test('下载触发异常保留错误并移除临时链接，不重复发起下载', (t) => {
  const error = new Error('下载触发失败')
  const state = setup(t, error)
  assert.throws(() => downloadFileUrl('/a.xlsx', 'a.xlsx', '/a.xlsx?download=true'), error)
  assert.equal(state.attached.size, 0)
  assert.deepEqual(state.opened, [])
})
