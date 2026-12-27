import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { effectScope, shallowRef } from 'vue'
import useAdminLocate from '~/composables/admin/useAdminLocate'
import { createSearchTargetResolver } from '~/composables/admin/layout/admin-search-target'

let root
let scope
let locator

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function () {
    return this.hidden ? [] : [this.getBoundingClientRect()]
  })
  root = document.createElement('div')
  root.getBoundingClientRect = () => ({ top: 60, bottom: 780, height: 720 })
  root.scrollBy = vi.fn()
  scope = effectScope()
  locator = scope.run(() => useAdminLocate(shallowRef(root)))
})

afterEach(() => {
  scope.stop()
  vi.useRealTimers()
})

test('定位设置行时优先匹配同分组的可见字段，分组仅描边标题', () => {
  root.innerHTML = `
    <section><h2>前台</h2><label>名称</label></section>
    <section><h2>后台</h2><label hidden>名称</label>
      <div data-setting-item><span data-setting-item-title>* 名称</span></div>
    </section>`
  const field = createSearchTargetResolver(root, { type: 'field', focus: '名称', context: '后台' })
  const section = createSearchTargetResolver(root, { type: 'section', focus: '后台' })
  expect(field()).toBe(root.querySelector('[data-setting-item]'))
  expect(section()).toBe(root.querySelector('section:last-child h2'))
})

test('整页搜索只定位到已加载的可见标题，不会选中整页或骨架', () => {
  root.innerHTML = '<h1 hidden>旧页</h1><div aria-busy="true"><h1>加载中</h1></div>'
  const page = createSearchTargetResolver(root, { type: 'page', focus: 'page' })
  expect(page()).toBeUndefined()
  root.insertAdjacentHTML('beforeend', '<header><h1>存储源管理</h1></header>')
  expect(page()).toBe(root.querySelector('header h1'))
})

test('跳过骨架中的标签，等待实际分区出现', () => {
  vi.stubGlobal('CSS', { escape: (s) => s })
  root.innerHTML =
    '<div aria-busy="true"><label><span data-admin-search-target="template"></span></label></div>'
  const tab = createSearchTargetResolver(root, { type: 'tab', focus: 'template' })
  expect(tab()).toBeNull()
  root.innerHTML = '<label><span data-admin-search-target="template"></span></label>'
  expect(tab()).toBe(root.firstElementChild)
})

test('异步字段优先于备用定位点，位置稳定后只滚动一次并自动清除描边', () => {
  root.innerHTML = '<h2>分组</h2>'
  locator.locate(
    createSearchTargetResolver(root, { type: 'field', focus: '名称', anchors: ['分组'] })
  )
  vi.advanceTimersByTime(200)
  expect(root.scrollBy).not.toHaveBeenCalled()
  const row = document.createElement('div')
  row.dataset.adminSearchField = '名称'
  root.append(row)
  row.getBoundingClientRect = vi
    .fn()
    .mockReturnValueOnce({ top: 950, height: 60, bottom: 1010 })
    .mockReturnValue({ top: 900, height: 60, bottom: 960 })
  vi.advanceTimersByTime(800)
  expect(root.scrollBy).toHaveBeenCalledOnce()
  expect(root.scrollBy).toHaveBeenCalledWith({ top: 630, behavior: 'smooth' })
  expect(row.hasAttribute('data-admin-located')).toBe(true)
  vi.advanceTimersByTime(2500)
  expect(row.hasAttribute('data-admin-located')).toBe(true)
  vi.advanceTimersByTime(500)
  expect(row.hasAttribute('data-admin-located')).toBe(false)
  expect(locator.hint.value.target).toBe(row)
  locator.clear()
  expect(locator.hint.value).toBeUndefined()
  expect(root.scrollBy).toHaveBeenCalledOnce()
})

test('再次定位和离开页面取消旧请求，舒适区域内不滚动', () => {
  root.innerHTML = '<h2>设置</h2>'
  const row = root.firstElementChild
  row.getBoundingClientRect = () => ({ top: 260, bottom: 320, height: 60 })
  const stale = root.appendChild(document.createElement('div'))
  locator.locate(() => stale, { message: '旧提示' })
  vi.advanceTimersByTime(16)
  locator.locate(() => row)
  vi.advanceTimersByTime(100)
  expect(root.scrollBy).not.toHaveBeenCalled()
  expect(locator.hint.value.target).toBe(row)
  expect(stale.hasAttribute('data-admin-located')).toBe(false)
  expect(row.hasAttribute('data-admin-located')).toBe(true)
  locator.locate(() => row, { message: '已离开页面' })
  scope.stop()
  vi.advanceTimersByTime(100)
  expect(row.hasAttribute('data-admin-located')).toBe(false)
  expect(locator.hint.value).toBeUndefined()
})

test('存储源控件连同标签一起描边，关闭提示时清除', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  root.innerHTML = `<div class="el-form-item">
    <label>网络代理</label><div data-storage-field-control="proxyId"></div>
  </div>`
  const row = root.firstElementChild
  const control = row.lastElementChild
  row.getBoundingClientRect = () => ({ top: 62, bottom: 102, height: 40 })
  locator.locate(() => control, { message: '修改代理', persistent: true })
  vi.advanceTimersByTime(4000)
  expect(root.scrollBy).toHaveBeenCalledWith({ top: -218, behavior: 'instant' })
  expect(locator.hint.value).toEqual({ target: row, message: '修改代理' })
  expect(row.hasAttribute('data-admin-located')).toBe(true)
  expect(control.hasAttribute('data-admin-located')).toBe(false)
  locator.clear()
  expect(row.hasAttribute('data-admin-located')).toBe(false)
})

test('已有滚动逻辑的入口只描边，多个入口连续定位互不残留', () => {
  root.innerHTML = '<h2>分组</h2><div data-setting-item><label>地址</label><input /></div>'
  const other = scope.run(() => useAdminLocate(shallowRef(root)))
  const heading = root.firstElementChild
  const field = root.lastElementChild
  locator.outline(heading)
  expect(heading.hasAttribute('data-admin-located')).toBe(true)
  other.outline(field.lastElementChild)
  expect(heading.hasAttribute('data-admin-located')).toBe(false)
  expect(field.hasAttribute('data-admin-located')).toBe(true)
  vi.advanceTimersByTime(2000)
  locator.outline(field)
  vi.advanceTimersByTime(2000)
  expect(field.hasAttribute('data-admin-located')).toBe(true)
  expect(root.scrollBy).not.toHaveBeenCalled()
  scope.stop()
  expect(field.hasAttribute('data-admin-located')).toBe(false)
})
