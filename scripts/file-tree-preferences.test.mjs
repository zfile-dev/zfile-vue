import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import * as vue from 'vue'
import { useStorage } from '@vueuse/core'
import ts from 'typescript'

const source = await readFile(
  new URL('../src/composables/file/useFileTreePreferences.ts', import.meta.url),
  'utf8'
)
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
})
function fixture(t, drawer) {
  const user = vue.reactive({ isLogin: false, username: '' }),
    mobile = vue.ref(false)
  const data = new Map(),
    registered = new Map()
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
    removeItem: (k) => data.delete(k),
  }
  const deps = {
    vue,
    '@vueuse/core': { useStorage },
    '~/utils': { isMobile: mobile },
    '~/utils/auth': { getToken: () => null },
    '~/stores/storage-config': { default: () => ({ loginInfo: user }) },
    '~/composables/user-preference/useUserPreferenceSync': {
      registerUserPreference: ({ key, ref }) => {
        registered.set(key, ref)
        return () => registered.delete(key)
      },
    },
  }
  const exports = {}
  new Function('require', 'exports', 'localStorage', outputText)((id) => deps[id], exports, storage)
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const prefs = scope.run(() => exports.default(drawer))
  function login(username) {
    Object.assign(user, { username, isLogin: !!username })
  }
  return { ...prefs, mobile, login, registered }
}

test('桌面和手机分别恢复开合状态，名称显示方式相同', (t) => {
  const { open, names, mobile } = fixture(t)
  assert.equal(open.value, true)
  open.value = false
  names.value = 'full'
  mobile.value = true
  assert.equal(open.value, false)
  assert.equal(names.value, 'full')
  open.value = true
  mobile.value = false
  assert.equal(open.value, false)
  mobile.value = true
  assert.equal(open.value, true)
})
test('切换账号和退出登录时分别恢复自己的设置，访客不占用账号同步', (t) => {
  const { open, names, login, registered } = fixture(t)
  login('林舟')
  names.value = 'full'
  open.value = false
  login('陈禾')
  assert.equal(names.value, 'fit')
  assert.equal(open.value, true)
  login('林舟')
  assert.equal(names.value, 'full')
  assert.equal(open.value, false)
  login('')
  assert.equal(registered.size, 0)
  assert.equal(open.value, true)
  assert.equal(names.value, 'fit')
})

test('平板在侧栏和抽屉之间切换时分别保存展开状态', (t) => {
  const drawer = vue.ref(true)
  const { open } = fixture(t, drawer)
  assert.equal(open.value, false)
  open.value = true
  drawer.value = false
  open.value = false
  drawer.value = true
  assert.equal(open.value, true)
  drawer.value = false
  assert.equal(open.value, false)
})
