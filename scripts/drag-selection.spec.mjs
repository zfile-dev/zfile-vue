import { expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { selectableFileItems } from '~/composables/file/useFileSelect'
import useDragSelect from '~/composables/file/useDragSelect'

vi.mock('~/composables/file/useFileLoading', () => ({
  default: () => ({ isNavigationTarget: () => false }),
}))
vi.mock('~/composables/useModalLayer', () => ({ hasBlockingModalLayer: () => false }))

it('点击网格视图切换按钮保留勾选，点击空白仍清空', () => {
  const el = document.createElement('div')
  el.innerHTML = '<button><span>列表</span></button><div></div>'
  const selected = ref([{ name: 'a' }])
  const scope = effectScope()
  scope.run(() => useDragSelect({ surfaceRef: ref(el), selectedItems: selected }))
  const click = (target) => {
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    window.dispatchEvent(new MouseEvent('mouseup'))
  }
  try {
    click(el.querySelector('span'))
    expect(selected.value).toHaveLength(1)
    click(el.lastElementChild)
    expect(selected.value).toHaveLength(0)
  } finally {
    scope.stop()
  }
})

it('框选经过挂载点、虚拟目录和返回行时仅选中真实文件和文件夹', () => {
  const surface = document.createElement('div')
  const items = [
    { type: 'BACK' },
    { type: 'ROOT', name: '1' },
    { type: 'ROOT', virtual: true, name: '中间' },
    { type: 'FOLDER', name: '工作' },
    { type: 'FILE', name: '示例.txt' },
  ]
  const selected = ref([])
  const scope = effectScope()
  const { setItemRef } = scope.run(() =>
    useDragSelect({
      surfaceRef: surface,
      selectableItems: selectableFileItems(items),
      selectedItems: selected,
    })
  )
  try {
    items.forEach((item, index) => {
      const el = document.createElement('div')
      el.getBoundingClientRect = () => new DOMRect(index * 20, 0, 10, 10)
      setItemRef(el, item)
    })
    surface.dispatchEvent(new MouseEvent('mousedown'))
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 55, clientY: 10 }))
    expect(selected.value).toEqual([])
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 10 }))
    expect(selected.value).toEqual(items.slice(3))
  } finally {
    window.dispatchEvent(new MouseEvent('mouseup'))
    scope.stop()
  }
})
