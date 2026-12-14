import { deferred } from './deferred.mjs'
import { expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createMarkdownResourceRenderer } from '~/components/md-preview/markdown-resources'

it('首次渲染移除未授权的属性，授权后只写入已解析的资源并保留片段', async () => {
  const loadUrl = vi.fn(async (path) =>
    path === '/docs/a.png' ? 'https://cdn.example/a?sig=ok' : null
  )
  const resolved = vi.fn(),
    failed = vi.fn()
  const renderer = createMarkdownResourceRenderer(
    { filePath: '/docs/readme.md', loadUrl },
    resolved,
    failed
  )
  const render = () => {
    const div = document.createElement('div')
    div.innerHTML = renderer.sanitize(
      '<img src="a.png#p" srcset="a.png 1x, denied.png 2x" onerror="bad()"><a href="denied.png">附件</a>'
    )
    return div
  }
  const before = render()
  expect(before.querySelector('img')).not.toBeNull()
  expect(before.querySelector('[src],[srcset],[href],[onerror]')).toBeNull()
  await flushPromises()
  const after = render()
  expect(after.querySelector('img').getAttribute('src')).toBe('https://cdn.example/a?sig=ok#p')
  expect(after.querySelector('img').getAttribute('srcset')).toBe('https://cdn.example/a?sig=ok 1x')
  expect(after.querySelector('a').hasAttribute('href')).toBe(false)
  expect(loadUrl).toHaveBeenCalledTimes(2)
  expect(resolved).toHaveBeenCalledOnce()
  expect(failed).toHaveBeenCalledWith('/docs/denied.png', expect.any(Error))
  renderer.dispose()
})

it('销毁后忽略迟到资源', async () => {
  const pending = deferred()
  const callback = vi.fn()
  const renderer = createMarkdownResourceRenderer(
    { filePath: '/readme.md', loadUrl: () => pending.promise },
    callback,
    callback
  )
  renderer.sanitize('<img src="photo.png">')
  await Promise.resolve()
  renderer.dispose()
  pending.resolve('https://cdn.example/photo.png')
  await flushPromises()
  expect(callback).not.toHaveBeenCalled()
})
