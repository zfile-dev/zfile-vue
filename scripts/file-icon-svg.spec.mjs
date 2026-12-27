import { describe, it, expect, vi } from 'vitest'
import {
  builtinSource,
  catalog,
  filterIconGroups,
  iconGroups,
  followAll,
  choices,
  resources,
  totalBytes,
} from '~/pages/admin/view-setting/file-icon-catalog'
import { parseIcon } from '~/pages/admin/view-setting/file-icon-assets'
import { previewerIcon } from '~/components/admin/view-setting/previewer-icon'
import { getFileIconName } from '~/constant/file-icon'
import { emptyFileIcons, siteFileIcon, resolveFileIcon } from '~/utils/file-icons'

vi.mock('~/http/request', () => ({ default: vi.fn() }))

describe('SVG 在线编辑', () => {
  it.each(choices.map((x) => x.key))('内置 %s 可以展开为可编辑的静态 SVG', (key) => {
    const source = builtinSource(key, { getPropertyValue: () => '' })
    const { light, dark } = parseIcon(source)
    expect(light).toContain('viewBox')
    expect(dark).not.toContain('var(')
  })
  it('导出属性只从元素上清理，保留文本、局部引用及夜间配色', () => {
    const input =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" class="icon"><defs><linearGradient id="p-id"><stop stop-color="#eee"/></linearGradient></defs><path p-id="1953" fill="url(#p-id)" data-dark-fill="#333" d="M0 0L1 1"/><text>p-id="1953"</text></svg>'
    const result = parseIcon(input)
    expect(result.source).toContain('fill="url(#p-id)"')
    expect(result.source).toContain('<text>p-id="1953"</text>')
    expect(result.dark).toContain('fill="#333"')
    expect(result.dark).not.toContain('<path p-id')
    expect(parseIcon(result.source).source).toBe(result.source)
    for (const attr of [
      'onclick="x"',
      'style="fill:red"',
      'href="file.svg"',
      'data-dark-class="a"',
    ]) {
      expect(() => parseIcon(input.replace('class="icon"', 'class="icon" ' + attr))).toThrow(
        '不支持属性'
      )
    }
    expect(() => parseIcon(input.replace('<path ', '<path bad="1" other="2" '))).toThrow(
      '不支持属性 bad、other'
    )
  })
  it('在同一份源码中独立预览夜间填充和描边', () => {
    const input =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#000" data-dark-fill="#fff" stroke="#555" data-dark-stroke="#eee" d="M0 0L10 10"/></svg>'
    const { light, dark } = parseIcon(input)
    expect(light).toContain(' fill="#000"')
    expect(dark).toContain(' fill="#fff"')
    expect(dark).toContain(' stroke="#eee"')
    for (const markup of [
      '<script/>',
      '<image href="icon.svg"/>',
      '<style/>',
      '<use/>',
      '<path fill="url(https://example.com)"/>',
    ]) {
      expect(() => parseIcon(input.replace('</svg>', markup + '</svg>'))).toThrow()
    }
  })
})
it('五项固定，多后缀图标靠前，去重不重复计算日夜或相同图片', () => {
  vi.stubGlobal('constant', { getFileIconName })
  const config = emptyFileIcons()
  config.extensions = { psd: { light: 'a' }, psb: { light: 'a', dark: 'b' } }
  const types = { image: ['jpg', 'png'], video: ['mp4', 'avi'], office: ['docx', 'rtf'] }
  const rows = catalog(config, types)
  expect(rows.slice(0, 7).map((row) => row.key)).toEqual([
    'folder',
    'mount',
    'root',
    'back',
    'file',
    'image',
    'video',
  ])
  expect(rows.find((x) => x.key === 'office').hint).toBe('rtf')
  expect(totalBytes(resources(rows), { a: 10, b: 21 })).toBe(
    totalBytes(resources(rows.filter((row) => !row.implicit)), { a: 10, b: 21 })
  )
  const extra = rows.filter((row) => row.group === 'extensions' && row.rule)
  expect(totalBytes(resources(extra), { a: 10, b: 21 })).toBe(31)
  expect(totalBytes(resources(extra), { a: 10 })).toBeNull()
  expect(totalBytes(resources(rows.slice(0, 2)), {})).toBe(
    totalBytes(resources(rows.slice(0, 1)), {})
  )
})

it('分类默认折叠，按后缀筛选时自动展开所属分类，保留手动展开状态', () => {
  vi.stubGlobal('constant', { getFileIconName })
  const config = emptyFileIcons()
  config.extensions = { psd: { builtin: 'image', parent: 'image' } }
  const groups = iconGroups(catalog(config, { image: ['jpg', 'svg'], office: ['docx'] }))
  const expanded = new Set(['image'])
  const filter = (term, category = '全部', custom = false) =>
    filterIconGroups(groups, category, term, custom, expanded)
  expect(
    filter('')
      .filter((g) => g.open)
      .map((g) => g.parent.key)
  ).toEqual(['image'])
  const [office] = filter('.DOCX')
  expect(office.parent.key).toBe('office')
  expect(office.open).toBe(true)
  expect(office.items.map((c) => c.key)).toEqual(['doc'])
  expect(filter('', '后缀规则').map((g) => g.items.map((c) => c.key))).toEqual([['psd']])
  expect(filter('', '全部', true).map((g) => g.parent.key)).toEqual(['image'])
  expect([...expanded]).toEqual(['image'])
})
it('全组跟随仅更新当前组的独立子项，父项修改同步到前台、预览和大小统计', () => {
  const types = { office: ['doc', 'docx'], image: ['jpg', 'svg'], text: ['js', 'txt'] }
  vi.stubGlobal('constant', { getFileIconName, fileTypeMap: types })
  const config = emptyFileIcons()
  config.icons = {
    office: { light: 'day', dark: 'night' },
    doc: { builtin: 'csv' },
    svg: { builtin: 'doc' },
  }
  config.extensions = { docx: { light: 'old' }, psd: { builtin: 'svg', parent: 'image' } }
  const groups = iconGroups(catalog(config, types))
  expect(siteFileIcon(config, 'doc', 'a.docx').rule.light).toBe('old')
  expect(siteFileIcon(config, 'doc', 'a.doc').rule.builtin).toBe('csv')
  followAll(config, groups.find((g) => g.parent.key === 'office').children)
  expect(config.icons.doc).toEqual({ inherit: true })
  expect(config.extensions.docx).toEqual({ parent: 'office', inherit: true })
  expect(config.extensions.psd).toEqual({ builtin: 'svg', parent: 'image' })
  expect(config.icons.svg).toEqual({ builtin: 'doc' })
  expect(config.extensions.jpg).toBeUndefined()
  config.icons.office = { light: 'new', dark: 'night' }
  const target = siteFileIcon(config, 'doc', 'sample.docx')
  expect(resolveFileIcon(target.name, target.rule, false).hash).toBe('new')
  expect(resolveFileIcon(target.name, target.rule, true).hash).toBe('night')
  const children = iconGroups(catalog(config, types)).find(
    (g) => g.parent.key === 'office'
  ).children
  expect(resources(children)).toEqual(['new', 'night'])
  expect(children.every((row) => row.target.name === 'office')).toBe(true)
  config.extensions.docx = { builtin: 'js' }
  expect(siteFileIcon(config, 'doc', 'a.docx').rule.builtin).toBe('js')
  delete config.icons.office
  expect(siteFileIcon(config, 'doc', 'a.doc').name).toBe('office')
})
it('文本与普通文件独立配置，支持继承、自定义夜间和精确后缀', () => {
  vi.stubGlobal('constant', { getFileIconName, fileTypeMap: { text: ['js', 'txt'] } })
  const config = emptyFileIcons()
  config.icons.file = { builtin: 'pdf' }
  config.icons.js = { inherit: true }
  expect(siteFileIcon(config, 'file', 'a.txt').rule).toBeUndefined()
  expect(siteFileIcon(config, 'js', 'a.js').rule).toBeUndefined()
  config.icons.text = { builtin: 'script', dark: 'night' }
  for (const [key, name] of [
    ['file', 'a.txt'],
    ['js', 'a.js'],
  ]) {
    const target = siteFileIcon(config, key, name)
    expect(resolveFileIcon(target.name, target.rule, false).builtin).toBe('script')
    expect(resolveFileIcon(target.name, target.rule, true).hash).toBe('night')
  }
  expect(siteFileIcon(config, 'file', 'README').rule.builtin).toBe('pdf')
  config.extensions.txt = { inherit: true, parent: 'image' }
  expect(siteFileIcon(config, 'file', 'a.TXT').name).toBe('image')
  expect(siteFileIcon(config, 'folder', 'a.TXT').name).toBe('folder')
})

describe('预览器使用一级分类的图标', () => {
  it('分类图标使用当前草稿，不受具体后缀或子图标影响', () => {
    const config = emptyFileIcons()
    config.icons.image = { light: 'draft-image', dark: 'draft-dark' }
    config.icons.svg = { builtin: 'video' }
    config.extensions.jpg = { builtin: 'audio' }
    for (const dark of [false, true]) {
      const { name, preview } = previewerIcon(config, 'image', dark)
      expect(name).toBe('image')
      expect(resolveFileIcon(name, preview.rule, preview.dark).hash).toBe(
        dark ? 'draft-dark' : 'draft-image'
      )
    }
    for (const key of ['video', 'audio', 'pdf', 'office', 'three3d']) {
      config.icons[key] = { builtin: 'csv' }
      expect(previewerIcon(config, key, false).preview.rule).toEqual({ builtin: 'csv' })
    }
    expect(previewerIcon(config, 'kkfileview', false)).toEqual(
      previewerIcon(config, 'office', false)
    )
  })
  it('文本分类没有自定义规则时只共用内置图形', () => {
    const config = emptyFileIcons()
    config.icons.file = { builtin: 'doc' }
    expect(previewerIcon(config, 'text', false)).toEqual({
      name: 'file',
      preview: { rule: undefined, dark: false },
    })
    config.icons.text = { builtin: 'js' }
    expect(previewerIcon(config, 'text', true).preview.rule).toEqual({ builtin: 'js' })
  })
})
