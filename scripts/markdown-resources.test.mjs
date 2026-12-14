import { loadModule } from './test-module.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'

const { resolveMarkdownPath, rewriteSrcset } = loadModule(
  'components/md-preview/markdown-resources.ts',
  { dompurify: {} }
)
for (const [reference, expected] of [
  ['./images/demo.png', '/docs/guide/images/demo.png'],
  ['../assets/demo.png', '/docs/assets/demo.png'],
  ['/assets/demo.png', '/assets/demo.png'],
  ['%E5%9B%BE%E7%89%87%20a%23b.png', '/docs/guide/图片 a#b.png'],
  ['a%2Bb.png', '/docs/guide/a+b.png'],
  ['%2e%2e/assets/demo.png', '/docs/assets/demo.png'],
]) {
  test(`文件所在目录解析 ${reference}`, () => {
    assert.deepEqual(resolveMarkdownPath(reference, '/docs/guide/readme.md'), {
      path: expected,
      fragment: '',
    })
  })
}

for (const reference of [
  '../../../secret.png',
  '%2f..%2fsecret',
  '..\\secret',
  'a%00.png',
  '%ZZ.png',
]) {
  test(`拒绝越界或非法资源路径 ${reference}`, () => {
    assert.throws(() => resolveMarkdownPath(reference, '/docs/guide/readme.md'))
  })
}

for (const reference of [
  '#heading',
  'https://cdn.example/a.png',
  '//cdn.example/a.png',
  'mailto:help@example.com',
  'data:image/png;base64,a',
]) {
  test(`外链和页内锚点不进入存储鉴权 ${reference}`, () => {
    assert.equal(resolveMarkdownPath(reference, '/docs/readme.md'), null)
  })
}

test('保留片段但不把文档中的查询参数合并进资源签名地址', () => {
  assert.deepEqual(
    resolveMarkdownPath('report.pdf?sign=forged&download=true#page=2', '/docs/readme.md'),
    {
      path: '/docs/report.pdf',
      fragment: '#page=2',
    }
  )
})

test('srcset 逐项重写并保留分辨率描述，过滤未授权候选', () => {
  const visited = []
  const result = rewriteSrcset('small.png 1x, large.png 2x, denied.png 3x', (url) => {
    visited.push(url)
    return url === 'denied.png' ? null : `https://files.example/${url}?sign=valid`
  })
  assert.deepEqual(visited, ['small.png', 'large.png', 'denied.png'])
  assert.equal(
    result,
    'https://files.example/small.png?sign=valid 1x, https://files.example/large.png?sign=valid 2x'
  )
})

test('srcset 保留 data URL 内部逗号及无描述符候选', () => {
  const values = []
  rewriteSrcset('data:image/png;base64,AAAA 1x, a.png, b.png 2x', (value) => {
    values.push(value)
    return value
  })
  assert.deepEqual(values, ['data:image/png;base64,AAAA', 'a.png', 'b.png'])
})
