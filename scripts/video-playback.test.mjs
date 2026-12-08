import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'
import * as vue from 'vue'

const source = await readFile(
  new URL('../src/components/file/preview/video-player/useArtPlayer.ts', import.meta.url),
  'utf8'
)
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
})

class TestArtPlayer extends EventEmitter {
  static RECONNECT_TIME_MAX = 2
  video = { crossOrigin: null }
  storage = { set() {} }

  constructor(options) {
    super()
    Object.assign(this.video, options.moreVideoAttr)
  }
}

async function openPlayer(t) {
  const modules = {
    vue,
    artplayer: TestArtPlayer,
    'artplayer-plugin-document-pip': () => ({}),
    '~/stores/file-data': { default: () => ({}) },
    '~/stores/storage-config': { default: () => ({ folderConfig: { permission: {} } }) },
    '~/utils': {},
    '~/utils/css-color': { readCssColorVar: () => '#409eff' },
    '~/utils/dom-target': {},
    '~/utils/debug-log': { devLog() {} },
    './icons': {},
  }
  const exports = {}
  new Function('require', 'exports', outputText)((id) => modules[id], exports)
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
    name: 'sample.mp4',
    url: 'https://cdn.example/sample.mp4',
    subtitles: [],
    onError,
    onCanPlay,
  })
  return { art, onError, onCanPlay }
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
