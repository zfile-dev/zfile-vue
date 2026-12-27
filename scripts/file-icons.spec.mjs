// @vitest-environment node
import { expect, it, vi } from 'vitest'
import { emptyFileIcons, parseFileIcons, resolveFileIcon, fileIconRule } from '~/utils/file-icons'
import { importPack, exportPack, validatePack } from '~/pages/admin/view-setting/file-icon-pack'
import { getFileIconName } from '~/utils/models/file'
import { getFileIconName as lookup } from '~/constant/file-icon'

it('精确后缀优先于别名，保留预览类型、显示名和挂载图标', () => {
  vi.stubGlobal('constant', { getFileIconName: lookup, fileTypeMap: { archive: ['zip'] } })
  const config = {
    version: 1,
    icons: { doc: { builtin: 'pdf' }, mount: { builtin: 'root' } },
    extensions: { docx: { light: 'x', dark: 'y' } },
  }
  expect(getFileIconName({ type: 'FILE', name: 'a', displayName: 'A.DOCX' })).toBe('doc')
  expect(getFileIconName({ type: 'FILE', name: 'a.zip', fileType: 'video' })).toBe('video')
  expect(fileIconRule(config, 'doc', 'A.DoCx')).toEqual({ light: 'x', dark: 'y' })
  expect(fileIconRule(config, 'doc', 'A.doc')).toEqual({ builtin: 'pdf' })
  expect(fileIconRule(config, 'mount', 'A.docx')).toEqual({ builtin: 'root' })
  expect(fileIconRule(config, 'folder', 'A.docx')).toBeUndefined()
  expect(fileIconRule(config, 'file', 'README')).toBeUndefined()
  expect(fileIconRule(config, 'file', 'a.constructor')).toBeUndefined()
  expect(parseFileIcons('not json')).toEqual(emptyFileIcons())
})
it('夜间跟随通用图标或使用独立 SVG', () => {
  expect(resolveFileIcon('doc', { light: 'x' }, true).hash).toBe('x')
  expect(resolveFileIcon('doc', { light: 'x', dark: 'y' }, false).hash).toBe('x')
  expect(resolveFileIcon('doc', { light: 'x', dark: 'y' }, true).hash).toBe('y')
  expect(resolveFileIcon('doc', { builtin: 'pdf' }, true).builtin).toBe('pdf')
  expect(resolveFileIcon('doc', { builtin: 'pdf' }, false).builtin).toBe('pdf')
})
it('图标包往返保留后缀、内置引用和夜间图标，重复资源只传一次', async () => {
  const hash = 'a'.repeat(64)
  const config = {
    version: 1,
    icons: { mount: { light: hash } },
    extensions: { psd: { builtin: 'doc', dark: hash } },
  }
  const load = vi.fn(async () => new Blob(['image data'], { type: 'image/svg+xml' }))
  const blob = await exportPack(config, load)
  const upload = vi.fn(async (file) => {
    expect(await file.text()).toBe('image data')
    return hash
  })
  expect(await importPack(blob, upload)).toEqual(config)
  expect(load).toHaveBeenCalledTimes(1)
  expect(upload).toHaveBeenCalledTimes(1)
})
it.each([
  { light: '../a.svg' },
  { light: 'ok.png' },
  { builtin: 'unknown' },
  { light: 'missing.svg' },
  { light: 'ok.png', builtin: 'doc' },
  { dark: 'ok.png' },
  { builtin: 'file', darkMode: 'same' },
  { builtin: 'file', darkMode: 'builtin' },
])('拒绝错误图标包规则 %o', (rule) => {
  expect(() =>
    validatePack({ ...emptyFileIcons(), icons: { doc: rule } }, new Set(['ok.png', '../a.svg']))
  ).toThrow()
})

it('分类和子项继承可无图片往返图标包', async () => {
  const config = {
    version: 1,
    icons: { doc: { inherit: true }, text: { builtin: 'file' } },
    extensions: {
      psd: { inherit: true, parent: 'image' },
      psb: { parent: 'image', builtin: 'svg' },
    },
  }
  const load = vi.fn()
  const zip = await exportPack(config, load)
  expect(await importPack(zip, load)).toEqual(config)
  expect(load).not.toHaveBeenCalled()
})
it.each([
  { icons: { office: { inherit: true } } },
  { icons: { mount: { inherit: true } } },
  { icons: { doc: { inherit: true, builtin: 'image' } } },
  { icons: { doc: { parent: 'image', inherit: true } } },
  { extensions: { jpg: { inherit: true } } },
  { extensions: { jpg: { inherit: true, parent: 'doc' } } },
  { extensions: { txt: { inherit: true, parent: 'text', darkMode: 'same' } } },
])('图标包拒绝无效的继承关系 %o', (partial) => {
  expect(() => validatePack({ ...emptyFileIcons(), ...partial }, new Set())).toThrow()
})
