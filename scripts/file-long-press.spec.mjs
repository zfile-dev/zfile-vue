import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const { showFileMenu, file } = vi.hoisted(() => ({
  showFileMenu: vi.fn(),
  file: { name: 'note.txt', path: '/', type: 'FILE' },
}))
vi.mock('ua-browser', () => ({ default: () => ({ os: 'iOS' }) }))
vi.mock('~/stores/file-data', () => ({ default: () => ({ fileList: [file] }) }))
vi.mock('~/composables/file/useFileContextMenu', () => ({ default: () => ({ showFileMenu }) }))
vi.mock('~/composables/file/useFileInteractionConfig', () => ({
  default: () => ({ contextMenuEnabled: ref(true) }),
}))
import useFileLongPressEvent from '~/composables/file/useFileLongPressEvent'

let scope
let target
const send = (type, node = target) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'pointerType', { value: 'touch' })
  node.dispatchEvent(event)
  return event
}
beforeEach(async () => {
  vi.useFakeTimers()
  showFileMenu.mockClear()
  const root = document.createElement('div')
  root.innerHTML =
    '<div data-file-card-item data-file-name="note.txt" data-file-type="FILE" data-path="/"><button data-file-card-open>note.txt</button><button>收藏</button></div>'
  target = root.querySelector('button')
  scope = effectScope()
  scope.run(() => useFileLongPressEvent(ref(root)))
  await nextTick()
})
afterEach(() => {
  scope.stop()
  vi.useRealTimers()
})

it('长按打开对应文件的菜单，松手时拦截会误触菜单项的合成点击', () => {
  const press = send('pointerdown')
  vi.advanceTimersByTime(800)
  expect(showFileMenu).toHaveBeenCalledWith(file, null, press)
  expect(send('contextmenu').defaultPrevented).toBe(true)
  send('pointerup')
  expect(send('touchend').defaultPrevented).toBe(true)
  send('pointerdown')
  send('pointerup')
  expect(send('touchend').defaultPrevented).toBe(false)
})

it('原生菜单先出现时不重复打开，滚动取消和收藏按钮不触发长按菜单', () => {
  send('pointerdown')
  expect(send('contextmenu').defaultPrevented).toBe(false)
  vi.advanceTimersByTime(800)
  expect(send('touchend').defaultPrevented).toBe(true)
  send('pointerdown')
  send('pointercancel')
  vi.advanceTimersByTime(800)
  send('pointerdown', target.nextElementSibling)
  vi.advanceTimersByTime(800)
  expect(showFileMenu).not.toHaveBeenCalled()
})
