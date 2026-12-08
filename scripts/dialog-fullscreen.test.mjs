import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as vue from 'vue'
import * as vueuse from '@vueuse/core'
import ts from 'typescript'

const key = 'zfile-dialog-fullscreen'

function loadModule(path, deps, window) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  new Function('require', 'exports', 'window', 'watch', 'nextTick', outputText)(
    (name) => deps[name],
    exports,
    window,
    vue.watch,
    vue.nextTick
  )
  return exports
}

function fixture(legacy) {
  const window = new EventTarget()
  let token = null
  const loads = new Map()
  const writes = []
  const storage = new Map(legacy ? [[key, JSON.stringify(legacy)]] : [])
  const deps = {
    vue,
    '@vueuse/core': {
      ...vueuse,
      useStorage: (key, initial, _, options) =>
        vueuse.useStorage(
          key,
          initial,
          {
            getItem: (name) => storage.get(name) ?? null,
            setItem: (name, value) => storage.set(name, value),
            removeItem: (name) => storage.delete(name),
          },
          options
        ),
    },
    '~/utils/auth': {
      getToken: () => token,
      getTokenChangeEvent: () => 'session',
      getTokenKey: () => 'token',
    },
    '~/api/home/user-preference': {
      DIALOG_FULLSCREEN_KEY: key,
      listUserPreferencesReq: () => new Promise((resolve) => loads.set(token, resolve)),
      batchSaveUserPreferencesReq: async (data) => {
        writes.push([token, data])
      },
    },
  }
  const sync = loadModule(
    '../src/composables/user-preference/useUserPreferenceSync.ts',
    deps,
    window
  )
  deps['~/composables/user-preference/useUserPreferenceSync'] = sync
  const { useDialogFullscreen } = loadModule(
    '../src/components/common/dialog/dialogFullscreenMemory.ts',
    deps,
    window
  )
  sync.startUserPreferenceSync()
  return {
    open: useDialogFullscreen,
    writes,
    storage,
    login(name) {
      token = name
      window.dispatchEvent(new Event('session'))
    },
    async respond(name, value) {
      loads.get(name)({ data: { [key]: value } })
      await vue.nextTick()
    },
  }
}

test('游客选择在弹窗之间共享，冲突的旧记录从窗口模式开始', () => {
  const { open, storage, writes } = fixture({ upload: true, pdf: false })
  assert.equal(open().value, false)
  open().value = true
  assert.equal(open().value, true)
  assert.equal(storage.get(key), 'true')
  assert.deepEqual(writes, [])
})

test('账号读取、切换及退出均隔离，加载期间的手动选择优先', async () => {
  const { open, login, respond, writes, storage } = fixture({ upload: true, pdf: true })
  const fullscreen = open()
  assert.equal(fullscreen.value, true)
  login('甲')
  assert.equal(fullscreen.value, false)
  login('乙')
  await respond('甲', true)
  assert.equal(fullscreen.value, false)
  fullscreen.value = true
  await respond('乙', false)
  assert.equal(fullscreen.value, true)
  fullscreen.value = false
  assert.deepEqual(writes, [
    ['乙', { [key]: true }],
    ['乙', { [key]: false }],
  ])
  login('甲')
  await respond('甲', true)
  assert.equal(fullscreen.value, true)
  login(null)
  assert.equal(fullscreen.value, true)
  assert.deepEqual(JSON.parse(storage.get(key)), { upload: true, pdf: true })
})
