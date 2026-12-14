import { loadModule } from './test-module.mjs'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import * as vue from 'vue'

class TestArtPlayer extends EventEmitter {
  static RECONNECT_TIME_MAX = 2
  video = {
    crossOrigin: null,
    pause() {
      this.paused = true
    },
    removeAttribute(name) {
      delete this[name]
    },
    load() {
      this.loading = Boolean(this.src)
    },
  }
  storage = { set() {} }

  constructor(options) {
    super()
    this.option = options
    Object.assign(this.video, options.moreVideoAttr, { src: options.url, loading: true })
  }

  destroy() {
    this.video.removeAttribute('src')
    this.emit('destroy')
  }
}

async function openPlayer(t, name = 'sample.mp4') {
  const modules = {
    vue,
    artplayer: TestArtPlayer,
    'hls.js/light': { isSupported: () => false },
    'artplayer-plugin-document-pip': () => ({}),
    '~/stores/file-data': { default: () => ({}) },
    '~/stores/storage-config': { default: () => ({ folderConfig: { permission: {} } }) },
    '~/utils': {},
    '~/utils/css-color': { readCssColorVar: () => '#409eff' },
    '~/utils/dom-target': {},
    '~/utils/debug-log': { devLog() {} },
    './icons': {},
  }
  const exports = loadModule('../src/components/file/preview/video-player/useArtPlayer.ts', modules)
  const player = exports.useArtPlayer({
    open() {},
    speed: vue.ref(1),
    volume: vue.ref(0.7),
    next: vue.ref(false),
    auto: vue.ref(false),
  })
  const onError = t.mock.fn()
  const onCanPlay = t.mock.fn()
  const art = await player.createPlayer({
    name,
    url: 'https://cdn.example/sample.mp4',
    subtitles: [],
    onError,
    onCanPlay,
  })
  return { player, art, onError, onCanPlay }
}

test('普通 MP4 从首次加载使用原生媒体请求模式', async (t) => {
  const { art } = await openPlayer(t)
  assert.equal(art.video.crossOrigin, null)
})

test('最后一次重试仍可恢复，后续故障重新计算重试次数', async (t) => {
  const { art, onError, onCanPlay } = await openPlayer(t)
  const failure = new Event('error')
  for (let attempt = 1; attempt <= TestArtPlayer.RECONNECT_TIME_MAX; attempt++) {
    art.emit('video:error', failure)
    art.emit('error', failure, attempt)
  }
  assert.equal(onError.mock.callCount(), 0)
  art.emit('video:canplay')
  art.emit('video:error', failure)
  assert.equal(onCanPlay.mock.callCount(), 1)
  assert.equal(onError.mock.callCount(), 0)
})

test('最后一次重试失败后上报媒体错误，恢复可播时通知界面', async (t) => {
  const { art, onError, onCanPlay } = await openPlayer(t)
  art.emit('error', new Event('error'), TestArtPlayer.RECONNECT_TIME_MAX)
  art.video.error = new Error('media load failed')
  art.emit('video:error', new Event('error'))
  assert.deepEqual(
    onError.mock.calls.map((call) => call.arguments),
    [[art.video.error]]
  )
  art.emit('video:canplay')
  assert.equal(onCanPlay.mock.callCount(), 1)
})

test('关闭预览释放媒体请求，已排队的重试不能取回视频地址', async (t) => {
  const { player, art } = await openPlayer(t)
  player.destroyPlayer()
  assert.equal(art.video.paused, true)
  assert.equal(art.video.loading, false)
  assert.equal(art.option.url, '')
  assert.equal(player.artInstance.value, null)
})

test('切换视频终止前一个请求，迟到的 HLS 处理器不能重新挂载旧视频', async (t) => {
  const { player, art } = await openPlayer(t, 'sample.m3u8')
  const next = await player.createPlayer({
    name: 'next.mp4',
    url: 'https://cdn.example/next.mp4',
    subtitles: [],
  })
  art.video.canPlayType = () => 'probably'
  art.option.customType.m3u8(art.video, 'https://cdn.example/sample.m3u8')
  assert.equal(art.video.src, undefined)
  assert.equal(art.video.loading, false)
  assert.equal(next.video.loading, true)
  player.destroyPlayer()
})
