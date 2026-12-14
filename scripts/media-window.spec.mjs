import { expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { h, nextTick, reactive, ref } from 'vue'
import { useMediaWindow } from '~/composables/file/useMediaWindow'
import { bindDeferredUrls, needsUrl, resolveFileUrls } from '~/composables/file/deferredUrls'
import { indexSidecars } from '~/components/file/preview/video-player/useSubtitleDanmuku'
import { deferred } from './deferred.mjs'

vi.mock('~/stores/file-data', () => ({ default: () => ({}) }))

const file = (name) => ({ type: 'FILE', path: '/', name })

it.each([true, false])(
  '5 万项队列按绝对序号跳转、聚焦和缩小范围，水平布局 %s',
  async (horizontal) => {
    const list = ref(Array.from({ length: 50000 }, (_, i) => i))
    const active = ref(0)
    const wrapper = mount(
      {
        setup() {
          const viewport = ref(null)
          const { rows, navigate } = useMediaWindow(
            viewport,
            () => list.value,
            () => active.value,
            () => horizontal,
            60
          )
          return () =>
            h(
              'div',
              { ref: viewport, onKeydown: navigate },
              rows.value.map(({ item, index }) =>
                h('button', { key: item, 'data-media-index': index }, String(item))
              )
            )
        },
      },
      { attachTo: document.body }
    )
    try {
      await flushPromises()
      const jump = async (key, expected) => {
        await wrapper.find('button').trigger('keydown', { key })
        await nextTick()
        expect(document.activeElement.textContent).toBe(String(expected))
        expect(wrapper.findAll('button').length).toBeLessThan(40)
      }
      await jump('End', 49999)
      await jump('Home', 0)
      active.value = 38888
      await flushPromises()
      expect(wrapper.find('[data-media-index="38888"]').exists()).toBe(true)
      list.value = [12, 58]
      await flushPromises()
      expect(wrapper.findAll('button').map((btn) => btn.text())).toEqual(['12', '58'])
    } finally {
      wrapper.unmount()
    }
  }
)

it('同名文件按目录隔离，首尾跳转只取所需项，预览、附件与缩略图按名称对应', async () => {
  const items = Array.from({ length: 50000 }, (_, i) => file(i + '.jpg'))
  items[0].url = '/first'
  const other = file('49999.jpg')
  const load = vi.fn(async (names) =>
    names.toReversed().map((name) => ({
      name,
      url: '/p/' + name,
      downloadUrl: '/d/' + name,
      thumbnailUrl: '/t/' + name,
    }))
  )
  bindDeferredUrls(items, load)
  bindDeferredUrls([other], async () => [])
  const rows = reactive(items)
  await resolveFileUrls([rows[0], rows[49998], rows[49999], rows[49999], other])
  expect(load.mock.calls[0][0]).toEqual(['49998.jpg', '49999.jpg'])
  expect(rows[49999]).toMatchObject({
    url: '/p/49999.jpg',
    downloadUrl: '/d/49999.jpg',
    thumbnailUrl: '/t/49999.jpg',
  })
  expect(other.url).toBeUndefined()
  expect(needsUrl(rows[49999])).toBe(false)
  expect(needsUrl(rows[1])).toBe(true)
  expect(needsUrl(file('hidden.jpg'))).toBe(false)
})

it('切换时已取消的链接不写回，失败后能重试，分批不超 200 条', async () => {
  const pending = deferred()
  const controller = new AbortController()
  const files = Array.from({ length: 401 }, (_, i) => file(i + '.mp3'))
  const load = vi
    .fn(async (names) => names.map((name) => ({ name, url: '/audio/' + name })))
    .mockReturnValueOnce(pending.promise)
    .mockRejectedValueOnce(new Error('temporary'))
  bindDeferredUrls(files, load)
  const first = resolveFileUrls([files[0]], controller.signal)
  controller.abort()
  pending.resolve([{ name: files[0].name, url: '/old' }])
  await expect(first).rejects.toMatchObject({ name: 'AbortError' })
  expect(files[0].url).toBeUndefined()
  await expect(resolveFileUrls([files[0]])).rejects.toThrow('temporary')
  await resolveFileUrls(files)
  expect(load.mock.calls.slice(2).map(([names]) => names.length)).toEqual([200, 200, 1])
  expect(files[400].url).toBe('/audio/400.mp3')
})

it('同一曲目的播放器和元数据读取合并未完成的请求', async () => {
  const track = file('track.wav')
  const pending = deferred()
  const load = vi.fn(() => pending.promise)
  bindDeferredUrls([track], load)
  const both = Promise.all([resolveFileUrls([track]), resolveFileUrls([reactive(track)])])
  pending.resolve([{ name: track.name, url: '/media' }])
  await both
  expect(load).toHaveBeenCalledOnce()
  expect(track.url).toBe('/media')
})

it('字幕和弹幕取完整目录，保留字幕顺序、忽略大小写并去重', () => {
  const files = Array.from({ length: 50000 }, (_, i) => file(i + '.mp4'))
  files.push(...['49999.ZH.srt', '49999.mp4-en.ASS', '499990.vtt', '49999.xml'].map(file))
  const index = indexSidecars(files)
  expect(index.subtitleFiles('49999.mp4').map((f) => f.name)).toEqual([
    '49999.ZH.srt',
    '49999.mp4-en.ASS',
  ])
  expect(index.xml('49999.mp4').name).toBe('49999.xml')
  expect(index.subtitleFiles('4999.mp4')).toEqual([])
})
