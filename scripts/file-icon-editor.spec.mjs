import { createRequire } from 'node:module'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { getFileIconName } from '~/constant/file-icon'
import request from '~/http/request'
import { createIconDrafts } from '~/pages/admin/view-setting/file-icon-drafts'
import { choices } from '~/pages/admin/view-setting/file-icon-catalog'
import FileIconEditor from '~/pages/admin/view-setting/components/FileIconEditor.vue'

const { ElButton, ElInputTag } = createRequire(import.meta.url)('element-plus')
vi.mock('~/components/common/dialog/ZDialog.vue', () => ({
  default: { template: '<div><slot/><slot name="footer"/></div>' },
}))
vi.mock('~/pages/admin/view-setting/components/FileIconCode.vue', () => ({
  __esModule: true,
  default: {
    name: 'FileIconCode',
    props: ['modelValue', 'label'],
    emits: ['update:modelValue'],
    template:
      '<textarea :value="modelValue" :aria-label="label" @input="$emit(\'update:modelValue\', $event.target.value)"></textarea>',
  },
}))
vi.mock('~/components/FileTypeIcon.vue', () => ({ default: { template: '<svg/>' } }))
vi.mock('~/components/SiteFileIcon.vue', () => ({ default: { template: '<svg/>' } }))
vi.mock('~/components/ZFilterSegment.vue', () => ({
  default: { name: 'ZFilterSegment', props: ['options', 'modelValue'], template: '<div/>' },
}))
vi.mock('~/stores/global-config', () => ({ default: () => ({ serverAddress: '' }) }))
vi.mock('~/composables/useToast', () => ({ useToast: () => ({ error: vi.fn() }) }))
vi.mock('~/http/request', () => ({ default: vi.fn() }))

let editor, input, apply
beforeEach(async () => {
  vi.stubGlobal('constant', { getFileIconName: () => null, fileTypeMap: {} })
  editor = mount(FileIconEditor, {
    props: { modelValue: false, existing: ['zip'] },
    global: {
      components: { ElButton, ElInputTag },
      stubs: { ElSelect: true, ElInput: true, ElOption: true },
    },
  })
  await editor.setProps({ modelValue: true })
  input = editor.get('#file-icon-suffix')
  apply = editor.get('button.el-button--primary')
})
afterEach(() => editor.unmount())

it('混合分隔符、前导点、重复值和未确认的最后一项都能正确处理', async () => {
  expect(apply.element.disabled).toBe(true)
  await input.setValue('.PSD，psb psd,')
  expect(editor.findAll('.el-tag').map((tag) => tag.text())).toEqual(['psd', 'psb'])
  await input.setValue('7Z')
  await input.trigger('keydown', { key: 'Enter', code: 'Enter' })
  expect(editor.findAll('.el-tag').length).toBe(3)
  await input.setValue('.C++')
  await apply.trigger('click')
  expect(editor.emitted('apply')).toEqual([[['psd', 'psb', '7z', 'c++'], { builtin: 'file' }]])
})
it.each([
  ['.Zip', '已有 .zip'],
  ['tar.gz', '最后一段'],
  ['-bad', '开头'],
  ['a@b', '仅支持'],
  ['x'.repeat(33), '32 位'],
])('后缀 %s 给出具体反馈，修正后可提交', async (text, feedback) => {
  await input.setValue(text)
  expect(editor.get('#suffix-help').text()).toContain(feedback)
  expect(apply.element.disabled).toBe(true)
  await input.setValue('valid_2')
  expect(input.attributes('aria-invalid')).toBe('false')
  expect(apply.element.disabled).toBe(false)
})
it('删除不合法标签后允许提交剩下的后缀', async () => {
  await input.setValue('txt, zip,')
  expect(apply.element.disabled).toBe(true)
  await input.trigger('keydown', { key: 'Backspace', code: 'Backspace' })
  await apply.trigger('click')
  expect(editor.emitted('apply')[0][0]).toEqual(['txt'])
})

it('新增后缀按尚未保存的预览类型归类，跟随时保存分类名', async () => {
  vi.stubGlobal('constant', { getFileIconName, fileTypeMap: { image: [] } })
  await editor.setProps({
    types: { image: ['psd', 'psb'] },
    parents: [{ key: 'image', target: { name: 'image' } }],
  })
  await input.setValue('psd, psb,')
  const source = editor.findAllComponents({ name: 'ZFilterSegment' })[0]
  source.vm.$emit('update:modelValue', 'inherit')
  await editor.vm.$nextTick()
  expect(editor.text()).not.toContain('跟随「图片」')
  expect(editor.getComponent({ name: 'FileIconSamples' }).props('target').name).toBe('image')
  await apply.trigger('click')
  expect(editor.emitted('apply')).toEqual([[['psd', 'psb'], { inherit: true, parent: 'image' }]])
})

it('系统图标一次展示全部，选中后记录内置图标，夜间仅跟随或单独设置', async () => {
  const grid = editor.get('[aria-label="选择系统图标"]')
  const buttons = grid.findAll('button')
  expect(buttons.map((b) => b.attributes('title'))).toEqual(choices.map((c) => c.title))
  expect(editor.text()).not.toMatch(/查看全部|收起|已选/)
  const night = editor.findAllComponents({ name: 'ZFilterSegment' })[1]
  expect(night.props('options').map((item) => item.value)).toEqual(['same', 'dark'])
  await input.setValue('dng')
  await grid.get('button[title="图片"]').trigger('click')
  expect(grid.get('[aria-pressed="true"]').attributes('title')).toBe('图片')
  await apply.trigger('click')
  expect(editor.emitted('apply')).toEqual([[['dng'], { builtin: 'image' }]])
})
it('分栏编辑内置图标时实时预览，取消后恢复原图标', async () => {
  const rule = { builtin: 'xls' }
  await editor.setProps({ modelValue: false })
  await editor.setProps({
    inline: true,
    row: {
      key: 'doc',
      name: 'doc',
      title: 'Word',
      parent: 'office',
      sample: '测试.docx',
      group: 'icons',
      rule,
      target: { name: 'doc', rule },
    },
  })
  const preview = editor.getComponent({ name: 'FileIconSamples' })
  const grid = editor.get('.zf-icon-choices')
  expect(preview.props('target').rule).toEqual(rule)
  expect(editor.vm.dirty).toBe(false)
  await grid.get('button[title="PDF"]').trigger('click')
  expect(editor.vm.dirty).toBe(true)
  expect(preview.props('target').rule).toEqual({ builtin: 'pdf' })
  await editor.vm.initialize()
  expect(editor.vm.dirty).toBe(false)
  expect(preview.props('target').rule).toEqual(rule)
  await grid.get('button[title="图片"]').trigger('click')
  expect(editor.find('button.el-button--primary').exists()).toBe(false)
  expect(editor.emitted('apply')).toEqual([
    [[], { builtin: 'pdf' }],
    [[], { builtin: 'image' }],
  ])
})

const vector =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M0 0L1 1" fill="#222" data-dark-fill="#eee"/></svg>'
it('本地预览按源码复用，提交前才上传且同一份 SVG 只上传一次', async () => {
  const drafts = createIconDrafts()
  request.mockReset()
  const key = drafts.stage(vector)
  expect(drafts.stage(vector)).toBe(key)
  expect(decodeURIComponent(drafts.get(key).dark)).toContain('fill="#eee"')
  expect(request).not.toHaveBeenCalled()
  const hash = 'a'.repeat(64)
  request.mockResolvedValueOnce({ data: hash })
  const existing = 'b'.repeat(64)
  const raw = {
    version: 1,
    icons: { image: { light: key, dark: existing } },
    extensions: { psd: { parent: 'image', light: key } },
  }
  const payload = JSON.parse(await drafts.serialize(JSON.stringify(raw)))
  expect(request).toHaveBeenCalledTimes(1)
  expect(request).toHaveBeenCalledWith(expect.objectContaining({ data: vector }))
  expect(payload.icons.image).toEqual({ light: hash, dark: existing })
  expect(payload.extensions.psd).toEqual({ light: hash, parent: 'image' })
  expect(raw.icons.image.light).toBe(key)
})
it('未完成的源码阻止提交，上传失败保留修改供重试，失效引用不可提交', async () => {
  request.mockReset()
  const drafts = createIconDrafts()
  const key = drafts.stage(vector)
  const raw = JSON.stringify({ version: 1, icons: { image: { light: key } }, extensions: {} })
  drafts.invalid.set('icons:doc', { light: '<svg' })
  await expect(drafts.serialize(raw)).rejects.toThrow('修正')
  expect(request).not.toHaveBeenCalled()
  drafts.invalid.clear()
  request.mockRejectedValueOnce(new Error('上传中断'))
  await expect(drafts.serialize(raw)).rejects.toThrow('上传中断')
  expect(drafts.get(key).source).toBe(vector)
  request.mockResolvedValueOnce({ data: 'a'.repeat(64) })
  expect(await drafts.serialize(raw)).not.toContain('draft-')
  drafts.reset()
  await expect(drafts.serialize(raw)).rejects.toThrow('失效')
})
it('清理草稿只保留仍被图标或后缀规则引用的源码', () => {
  const drafts = createIconDrafts()
  const light = drafts.stage(vector),
    dark = drafts.stage(vector.replace('#222', '#ccc'))
  drafts.prune({ icons: {}, extensions: { psd: { builtin: 'file', dark } } })
  expect(drafts.get(light)).toBeUndefined()
  expect(drafts.get(dark)).toBeDefined()
})

async function setSegment(label, value) {
  const segment = editor
    .findAllComponents({ name: 'ZFilterSegment' })
    .find((item) => item.attributes('aria-label') === label)
  segment.vm.$emit('update:modelValue', value)
  await editor.vm.$nextTick()
  await flushPromises()
}
it('区分空白与错误的 SVG，修正后恢复共用的日夜预览', async () => {
  await input.setValue('psb')
  await setSegment('图标来源', 'svg')
  expect(editor.text()).not.toMatch(/载入内置源码|全屏编辑源码/)
  const code = editor.get('textarea')
  await code.setValue('  ')
  const panels = editor.findAll('.zf-icon-canvas')
  expect(panels).toHaveLength(2)
  for (const panel of panels) expect(panel.text()).toContain('待添加通用 SVG')
  await code.setValue('<svg')
  for (const panel of panels) {
    expect(panel.text()).toContain('通用 SVG 有误')
    expect(panel.get('.zf-icon-issue span').attributes('title')).toContain(
      'SVG 格式错误，请检查标签是否闭合'
    )
    expect(panel.text()).not.toContain('待添加')
  }
  expect(editor.get('[role="alert"]').text()).toContain('SVG 格式错误，请检查标签是否闭合')
  expect(apply.element.disabled).toBe(true)
  await code.setValue(vector)
  expect(apply.element.disabled).toBe(false)
  for (const panel of panels) {
    expect(panel.find('.zf-icon-issue').exists()).toBe(false)
    expect(panel.get('img').attributes('src')).toMatch(/^data:image\/svg\+xml/)
  }
})
it('独立夜间源码报错只影响夜间，切换回跟随时使用通用源码', async () => {
  await input.setValue('psb')
  await setSegment('图标来源', 'svg')
  await editor.get('textarea').setValue(vector)
  await setSegment('夜间模式', 'dark')
  expect(editor.find('[aria-label="编辑哪张图标"]').exists()).toBe(false)
  expect(editor.get('textarea[aria-label="白天 SVG 源码"]').element.value).toBe(vector)
  const darkCode = editor.get('textarea[aria-label="夜间 SVG 源码"]')
  const day = editor.get('.zf-icon-preview-light')
  const night = editor.get('.zf-icon-preview-dark')
  expect(night.text()).toContain('待添加夜间 SVG')
  await darkCode.setValue(vector.replace('viewBox', 'bad'))
  expect(day.find('img').exists()).toBe(true)
  expect(night.text()).toContain('夜间 SVG 有误')
  expect(editor.get('[role="alert"]').text()).toContain('请填写有效的 viewBox')
  expect(night.text()).not.toContain('待添加')
  expect(apply.element.disabled).toBe(true)
  await setSegment('夜间模式', 'same')
  expect(night.find('img').exists()).toBe(true)
  expect(apply.element.disabled).toBe(false)
  expect(editor.findAll('textarea')).toHaveLength(1)
  await setSegment('夜间模式', 'dark')
  expect(editor.get('textarea[aria-label="夜间 SVG 源码"]').element.value).toContain('bad=')
  await editor.get('textarea[aria-label="白天 SVG 源码"]').setValue('<svg')
  expect(editor.findAll('[role="alert"]')).toHaveLength(2)
  expect(day.text()).toContain('白天 SVG 有误')
  expect(night.text()).toContain('夜间 SVG 有误')
})

it('两份 SVG 分别上传并保存，异步读取完成顺序不影响目标', async () => {
  await input.setValue('psb')
  await setSegment('图标来源', 'svg')
  await setSegment('夜间模式', 'dark')
  const file = editor.get('input[type=file]')
  async function upload(mode, text) {
    await editor.get('button[aria-label="上传' + mode + ' SVG"]').trigger('click')
    Object.defineProperty(file.element, 'files', {
      configurable: true,
      value: [{ name: 'test.svg', size: 128, text }],
    })
    await file.trigger('change')
  }
  let finishDay
  await upload(
    '白天',
    () =>
      new Promise((resolve) => {
        finishDay = resolve
      })
  )
  const dark = vector.replace('#eee', '#aaa')
  await upload('夜间', async () => dark)
  finishDay(vector)
  await flushPromises()
  expect(editor.get('textarea[aria-label="白天 SVG 源码"]').element.value).toBe(vector)
  expect(editor.get('textarea[aria-label="夜间 SVG 源码"]').element.value).toBe(dark)
  expect(decodeURIComponent(editor.get('.zf-icon-preview-dark img').attributes('src'))).toContain(
    '#aaa'
  )
  await apply.trigger('click')
  const rule = editor.emitted('apply')[0][1]
  expect(rule.light).toMatch(/^draft-/)
  expect(rule.dark).toMatch(/^draft-/)
  expect(rule.light).not.toEqual(rule.dark)
})
it('白天全部系统图标与夜间源码可以同时操作', async () => {
  await input.setValue('psb')
  await setSegment('夜间模式', 'dark')
  expect(editor.findAll('.zf-icon-choices button')).toHaveLength(choices.length)
  await editor.get('textarea[aria-label="夜间 SVG 源码"]').setValue(vector)
  await editor.get('.zf-icon-choices button[title="图片"]').trigger('click')
  await apply.trigger('click')
  expect(editor.emitted('apply')[0][1]).toEqual({
    builtin: 'image',
    dark: expect.stringMatching(/^draft-/),
  })
})

it('粘贴带导出属性的 SVG 后自动清理，预览、草稿、体积与上传使用相同内容', async () => {
  const raw = vector
    .replace(
      '<svg ',
      '<svg t="1798261121749" class="icon" version="1.1" p-id="1952" width="200" height="200" '
    )
    .replace('<path ', '<path p-id="1953" ')
  await input.setValue('psb')
  await setSegment('图标来源', 'svg')
  await editor.get('textarea').setValue(raw)
  expect(editor.get('textarea').element.value).toBe(raw)
  expect(editor.text()).toContain('已忽略属性 t、class、version、p-id')
  expect(apply.element.disabled).toBe(false)
  const preview = decodeURIComponent(
    editor.get('.zf-icon-preview-light img').attributes('src').split(',')[1]
  )
  expect(preview).not.toMatch(/ (t|p-id|class|version)=/)
  expect(preview).toContain('width="200"')
  expect(preview).toContain('data-dark-fill="#eee"')
  expect(editor.get('.zf-icon-preview-light').text()).toContain(preview.length + ' B')
  const drafts = createIconDrafts()
  const key = drafts.stage(raw)
  expect(drafts.stage(raw.replace('1953', '1954'))).toBe(key)
  expect(drafts.get(key).source).toBe(preview)
  expect(drafts.get(key).bytes).toBe(preview.length)
  request.mockReset()
  request.mockResolvedValueOnce({ data: 'a'.repeat(64) })
  await drafts.serialize(
    JSON.stringify({ version: 1, icons: {}, extensions: { psb: { light: key } } })
  )
  expect(request).toHaveBeenCalledWith(expect.objectContaining({ data: preview }))
})
