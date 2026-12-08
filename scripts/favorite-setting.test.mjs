import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import * as vue from 'vue'
import ts from 'typescript'

class ConfigRefreshError extends Error {}

const mountSetting = async ({ save = async () => true } = {}) => {
  const source = await readFile(
    new URL('../src/composables/admin/useFavoriteSetting.ts', import.meta.url),
    'utf8'
  )
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const configData = vue.ref({ favoriteEnabled: true, siteName: 'ZFile' })
  const requests = []
  const messages = []
  const exports = {}
  const dependencies = {
    vue,
    '~/composables/admin/useAdminConfigPage': {
      default: () => ({
        configData,
        saveData: async (payload) => {
          requests.push(payload)
          return save(payload)
        },
      }),
    },
    '~/api/admin/config-state': { ConfigRefreshError },
    '~/api/admin/admin-setting': {},
    '~/composables/useToast': {
      useToast: () => ({ success: (message) => messages.push(message) }),
    },
  }
  new Function('require', 'exports', outputText)((name) => {
    if (name in dependencies) return dependencies[name]
    throw new Error(`未提供测试依赖：${name}`)
  }, exports)
  return { state: exports.default(), requests, messages }
}

test('关闭收藏只提交收藏字段，保存后结束忙碌状态', async () => {
  const { state, requests, messages } = await mountSetting()
  await state.handleFavoriteToggle(false)
  assert.deepEqual(requests, [{ favoriteEnabled: false }])
  assert.equal(state.favoriteEnabled.value, false)
  assert.equal(state.favoriteSaving.value, false)
  assert.deepEqual(messages, ['文件收藏已关闭'])
})

for (const [name, save, enabled] of [
  [
    '写入失败回退开关',
    async () => {
      throw new Error('保存失败')
    },
    true,
  ],
  ['未执行保存回退开关', async () => false, true],
  [
    '已保存但重载失败保留已提交状态',
    async () => {
      throw new ConfigRefreshError('重新加载失败')
    },
    false,
  ],
]) {
  test(name, async () => {
    const { state, messages } = await mountSetting({ save })
    await state.handleFavoriteToggle(false)
    assert.equal(state.favoriteEnabled.value, enabled)
    assert.equal(state.favoriteSaving.value, false)
    assert.deepEqual(messages, [])
  })
}

test('关闭收藏立即提交，保存期间忽略再次切换', async () => {
  let finishSave
  const { state, requests } = await mountSetting({
    save: () =>
      new Promise((resolve) => {
        finishSave = resolve
      }),
  })
  const pending = state.handleFavoriteToggle(false)
  assert.equal(state.favoriteSaving.value, true)
  assert.deepEqual(requests, [{ favoriteEnabled: false }])
  await state.handleFavoriteToggle(true)
  assert.equal(requests.length, 1)
  finishSave(true)
  await pending
  assert.equal(state.favoriteEnabled.value, false)
  assert.equal(state.favoriteSaving.value, false)
})
