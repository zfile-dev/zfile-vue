import { expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import useDragSelect from '~/composables/file/useDragSelect'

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
