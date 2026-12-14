import { it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h, ref, nextTick } from 'vue'
import { gridOffsets, windowRange, useFileGrid } from '~/composables/file/useFileViewport'
import { useGalleryWindow } from '~/composables/file/useGalleryWindow'
vi.mock('~/utils', () => import('~/utils/models/file'))

vi.mock('~/composables/user-preference/useUserPreferenceSync', () => ({
  registerUserPreference: () => {},
}))

it('网格始终保留整行，跨组时上一行不足一行也要给组头留出位置', () => {
  const offsets = gridOffsets(9, 3, 120, 36, (i) => i === 2 || i === 7)
  expect(offsets).toEqual([0, 0, 120, 156, 156, 156, 276, 396, 432, 552])
  expect(windowRange(offsets, { top: 170, bottom: 276 })).toEqual({
    start: 3,
    end: 6,
    before: 156,
    after: 276,
  })
  expect(windowRange(offsets, { top: 400, bottom: 800 })).toEqual({
    start: 7,
    end: 9,
    before: 396,
    after: 0,
  })
  expect(windowRange([0], { top: 0, bottom: 500 })).toEqual({
    start: 0,
    end: 0,
    before: 0,
    after: 0,
  })
})

const fakeScroll = (element, parent) => {
  Object.defineProperties(parent, {
    clientHeight: { value: 600 },
    scrollHeight: { value: 4000000 },
  })
  parent.style.overflowY = 'auto'
  parent.getBoundingClientRect = () => ({ top: 0, bottom: 600 })
  element.getBoundingClientRect = () => ({ top: -parent.scrollTop })
}
const files = Array.from({ length: 50000 }, (_, i) => ({
  type: 'FILE',
  path: '/',
  name: 'img' + i + '.jpg',
}))

it('大列表直接定位第 5 万项，返回首屏后卸载末尾行', async () => {
  let grid
  const wrapper = mount(
    {
      setup() {
        const el = ref(null)
        grid = useFileGrid(el, () => files, 46, 'table')
        return () =>
          h(
            'section',
            h(
              'div',
              { ref: el },
              grid.visible.value.items.map((i) => h('button', i.name))
            )
          )
      },
    },
    { attachTo: document.body }
  )
  try {
    fakeScroll(wrapper.get('div').element, wrapper.element)
    expect(wrapper.findAll('button').length).toBeLessThan(100)
    await grid.reveal('img49999.jpg', 'FILE')
    await nextTick()
    expect(wrapper.text()).toContain('img49999.jpg')
    expect(wrapper.findAll('button').length).toBeLessThan(100)
    wrapper.element.scrollTop = 0
    await wrapper.trigger('scroll')
    expect(wrapper.text()).toContain('img0.jpg')
    expect(wrapper.text()).not.toContain('img49999.jpg')
  } finally {
    wrapper.unmount()
  }
})

it.each(['masonry', 'grid', 'rows'])('相册 %s 只挂载窗口内条目并能展开末尾分组', async (layout) => {
  const collapsed = ref(true)
  let gallery
  const items = files.slice(0, 2000)
  const wrapper = mount(
    {
      setup() {
        gallery = useGalleryWindow({
          source: () => items,
          sections: () => [
            { key: 'first', items: items.slice(0, 1980), collapsed: false },
            { key: 'last', items: items.slice(1980), collapsed: collapsed.value },
          ],
          grouped: () => true,
          settings: () => ({
            layout,
            column: 4,
            gridRatio: 'square',
            columnSpacing: 8,
            rowSpacing: 8,
            targetRowHeight: 200,
          }),
          width: () => 840,
          padding: () => 8,
          caption: () => 34,
          masonryHeight: (file) => (file.name.startsWith('img1') ? 170 : 230),
          ratio: () => 1,
          pinned: new Map(),
        })
        return () =>
          h(
            'section',
            h(
              'div',
              { ref: gallery.gridRoot },
              gallery.visible.value.groups.flatMap((g) =>
                g.columns.flatMap((col) => col.items.map((item) => h('button', item.name)))
              )
            )
          )
      },
    },
    { attachTo: document.body }
  )
  try {
    fakeScroll(wrapper.get('div').element, wrapper.element)
    await flushPromises()
    expect(wrapper.text()).toContain('img0.jpg')
    expect(wrapper.text()).not.toContain('img1999.jpg')
    collapsed.value = false
    await gallery.reveal('img1999.jpg')
    await nextTick()
    expect(wrapper.text()).toContain('img1999.jpg')
    expect(wrapper.findAll('button').length).toBeLessThan(100)
  } finally {
    wrapper.unmount()
  }
})
