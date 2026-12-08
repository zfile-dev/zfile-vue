import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'
import * as vue from 'vue'

const source = await readFile(
  new URL('../src/components/file/preview/video-player/useVideoMemory.ts', import.meta.url),
  'utf8'
)
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
})
function fixture(t, { username = null, local = {}, remote = {} } = {}) {
  const account = vue.ref(username),
    active = new Map(),
    storage = new Map(Object.entries(local).map(([key, value]) => [key, vue.ref(value)]))
  const exports = {}
  const deps = {
    vue,
    '@vueuse/core': {
      useStorage(key, initial) {
        if (!storage.has(key)) storage.set(key, vue.ref(structuredClone(initial)))
        return storage.get(key)
      },
    },
    '~/composables/user-preference/useUserPreferenceSync': {
      registerUserPreference({ key, ref }) {
        active.set(key, ref)
        if (key in remote) ref.value = structuredClone(remote[key])
        return () => active.delete(key)
      },
    },
  }
  new Function('require', 'exports', outputText)((id) => deps[id], exports)
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const player = scope.run(() => exports.useVideoMemory(account))
  return { account, active, player }
}

test('换片清空本次倍速，保留浏览器音量和旧版连播选项', (t) => {
  const { player, active } = fixture(t, {
    local: { artplayer_settings: { volume: 0.36 }, 'zfile-video-auto-player-next': true },
  })
  player.open('一')
  assert.equal(player.volume.value, 0.36)
  assert.equal(player.next.value, true)
  player.speed.value = 1.75
  player.volume.value = 0.52
  player.setScope('speed', 'account')
  player.open('二')
  assert.equal(player.speed.value, 1)
  assert.equal(player.volume.value, 0.52)
  assert.equal(active.size, 0)
})
test('选择此视频保留当前值，同一视频重开后恢复，另一个视频独立', (t) => {
  const { player } = fixture(t)
  player.open('目录甲/一')
  player.speed.value = 1.5
  player.setScope('speed', 'file')
  player.open('目录乙/一')
  assert.equal(player.speed.value, 1)
  player.speed.value = 2
  player.open('目录甲/一')
  assert.equal(player.speed.value, 1.5)
  player.open('目录乙/一')
  assert.equal(player.speed.value, 2)
})
test('仅账号范围的改动会改变账号值，恢复及撤销范围不覆盖各处的值', (t) => {
  const { player, active } = fixture(t, {
    username: '甲',
    remote: { 'zfile-video-memory-scopes': { speed: 'account' }, 'zfile-video-speed': 1.75 },
  })
  player.open('一')
  assert.equal(player.speed.value, 1.75)
  assert.equal(player.next.value, false)
  player.setScope('speed', 'browser')
  player.speed.value = 1.25
  assert.equal(active.get('zfile-video-speed').value, 1.75)
  const scopes = { ...player.scopes.value }
  player.replaceScopes(player.defaults.value)
  assert.equal(player.speed.value, 1)
  player.replaceScopes(scopes)
  assert.equal(player.speed.value, 1.25)
  player.setScope('speed', 'account')
  assert.equal(active.get('zfile-video-speed').value, 1.25)
})
test('退出登录恢复访客原有选择，取消账号订阅', (t) => {
  const { player, account, active } = fixture(t)
  player.open('一')
  player.setScope('next', 'file')
  player.next.value = true
  account.value = '甲'
  assert.equal(player.scopes.value.next, 'account')
  assert.equal(player.next.value, false)
  account.value = null
  assert.equal(active.size, 0)
  assert.equal(player.scopes.value.next, 'file')
  assert.equal(player.next.value, true)
})
