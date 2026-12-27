import { loadModule as load } from './test-module.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as vue from 'vue'

const createPreviewer = async () => {
  const keys = ['video', 'audio', 'image', 'pdf', 'text', 'office', 'three3d', 'kkfileview']
  const module = await load('composables/admin/usePreviewerConfig.ts', {
    '~/constant': {
      constant: {
        fileTypeMap: Object.fromEntries(keys.map((key) => [key, []])),
        previewerConfig: Object.fromEntries(
          keys.map((key, priority) => [key, { key, name: key, priority }])
        ),
      },
    },
    '~/utils': {
      splitSuffixList: (value) => value.split(',').filter(Boolean),
      sortPreviewersByPriority: (items, priorities) =>
        [...items].sort(
          (a, b) =>
            (priorities ? priorities[a.key] : a.priority) -
            (priorities ? priorities[b.key] : b.priority)
        ),
    },
  })
  return module.default
}

test('预览冲突草稿删除和排序不修改页面；放弃后重开恢复页面当前配置', async () => {
  const usePreviewerConfig = await createPreviewer()
  const page = vue.ref({
    customVideoSuffix: 'mp4',
    customTextSuffix: 'mp4,txt',
    announcement: '页面未保存公告',
  })
  const parent = usePreviewerConfig(page)
  parent.initPreviewerOrder()
  const draft = vue.ref(parent.getSettings())
  const editor = usePreviewerConfig(draft)
  editor.initPreviewerOrder()
  editor.keepOnlyActiveForSuffix('mp4')
  editor.reorderInvolvedPreviewers(['video', 'text'], ['text', 'video'])
  assert.equal(page.value.customTextSuffix, 'mp4,txt')
  assert.equal(page.value.previewerPriority, undefined)
  assert.equal(parent.isPreviewerDirty.value, false)
  draft.value = parent.getSettings()
  editor.initPreviewerOrder()
  assert.equal(editor.conflictSummary.value.length, 1)
  assert.equal(editor.previewerOrder.value[0].key, 'video')
})

test('应用预览草稿只更新预览字段，保留其他页面草稿与未保存标记', async () => {
  const usePreviewerConfig = await createPreviewer()
  const page = vue.ref({
    customVideoSuffix: 'mp4',
    customTextSuffix: 'mp4,txt',
    announcement: '未保存公告',
  })
  const parent = usePreviewerConfig(page)
  parent.initPreviewerOrder()
  const draft = vue.ref(parent.getSettings())
  const editor = usePreviewerConfig(draft)
  editor.initPreviewerOrder()
  editor.keepOnlyActiveForAll()
  draft.value.announcement = '不属于预览配置'
  parent.applySettings(draft.value, editor.previewerOrder.value)
  assert.equal(page.value.customTextSuffix, 'txt')
  assert.equal(page.value.announcement, '未保存公告')
  assert.equal(parent.isPreviewerDirty.value, true)
  editor.setSuffixes('text', ['changed'])
  assert.equal(page.value.customTextSuffix, 'txt')
})

test('存储类型来回切换时只接受最后一次元数据响应，并保持加载状态到最新请求完成', async () => {
  const pending = []
  const { useStorageSourceParams } = await load(
    'pages/admin/storage-edit/composables/useStorageSourceParams.ts',
    {
      '~/api/admin/admin-storage': {
        storageParamsReq: () => new Promise((resolve) => pending.push(resolve)),
      },
      '~/utils': { convertStr: (v) => v, toNumberOrNull: (v) => (v === null ? null : Number(v)) },
    }
  )
  const scope = vue.effectScope()
  const item = vue.ref({ type: '', storageSourceAllParam: {} })
  const state = scope.run(() => useStorageSourceParams(item, vue.ref(false)))
  for (const type of ['a', 'b', 'a']) {
    item.value.type = type
    await vue.nextTick()
  }
  const result = (value) => ({
    data: [{ key: 'host', type: 'input', condition: '', defaultValue: value }],
  })
  pending[0](result('old-a'))
  pending[1](result('old-b'))
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(item.value.storageSourceAllParam.host, undefined)
  assert.equal(state.paramsLoading.value, true)
  pending[2](result('current-a'))
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(item.value.storageSourceAllParam.host, 'current-a')
  assert.equal(state.paramsLoading.value, false)
  scope.stop()
})

test('地址改回原值后迟到的探测也只属于发起时的配置', async (t) => {
  const requests = []
  const dependencies = {
    './useStorageProbeRequest': await load(
      'pages/admin/storage-edit/composables/useStorageProbeRequest.ts',
      {}
    ),
    '~/utils/http-error': await load('utils/http-error.ts', {}),
    '~/api/admin/admin-storage': {
      testStorageConnectionReq: () => new Promise((resolve) => requests.push(resolve)),
    },
  }
  const { useStorageTestConnection } = await load(
    'pages/admin/storage-edit/composables/useStorageTestConnection.ts',
    dependencies,
    { useToast: () => ({}) }
  )
  const item = vue.ref({ type: 'webdav', storageSourceAllParam: { address: 'A' } })
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const probe = scope.run(() => useStorageTestConnection(item))
  const first = probe.testConnection()
  item.value.storageSourceAllParam.address = 'B'
  item.value.storageSourceAllParam.address = 'A'
  assert.equal(probe.testState.value, 'changed')
  await vue.nextTick()
  assert.equal(probe.testState.value, 'changed')
  const second = probe.testConnection()
  requests[0]({ data: { success: true } })
  await first
  assert.equal(probe.testState.value, 'testing')
  assert.equal(probe.testResult.value, null)
  requests[1]({ data: { success: false } })
  await second
  assert.equal(probe.testState.value, 'failed')
})

test('新增存储源先更新草稿基准，再进入编辑页，确认配置权限时跳转到该存储源', async () => {
  const events = []
  let onAction
  const { useStorageEditSubmit } = await load(
    'pages/admin/storage-edit/composables/useStorageEditSubmit.ts',
    {
      '~/api/admin/admin-storage': { saveStorageSettingReq: async () => ({ data: { id: 42 } }) },
      '~/components/messageBox/messageBox': {
        default: {
          async confirm(_message, _title, options) {
            onAction = options.callback
          },
        },
      },
    },
    { useToast: () => ({ success() {} }) }
  )
  const storageItem = vue.ref({ reauthorized: true })
  const loading = vue.ref(false)
  const { submitForm } = useStorageEditSubmit({
    storageEditForm: vue.ref({ validate: (callback) => callback(true) }),
    storageItem,
    loading,
    isEditMode: vue.ref(false),
    router: { replace: (path) => events.push(path), push: (path) => events.push(path) },
    handleValidationFailure: () => assert.fail('不应触发校验失败'),
    onSaved: () => {
      assert.equal(storageItem.value.reauthorized, false)
      events.push('saved')
    },
  })
  submitForm()
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(events, ['saved', '/admin/storage-edit/42'])
  assert.equal(loading.value, false)
  onAction('confirm')
  assert.equal(events.at(-1), '/admin/storage-permission/42')
})

test('账户密码遵循站点最短长度和表单上限，未填写时保留原密码', async () => {
  const { createPasswordStrengthRule } = await load('utils/password-strength.ts', {})
  let minimum = 4
  const rule = createPasswordStrengthRule(
    () => 2,
    () => minimum,
    255
  )
  const validate = (value) => new Promise((resolve) => rule.validator({}, value, resolve))
  assert.equal(await validate(''), undefined)
  assert.equal(await validate('ab12'), undefined)
  assert.ok(await validate('a1!'))
  assert.ok(await validate('a1'.repeat(128)))
  minimum = 8
  assert.ok(await validate('abcd12'))
  assert.ok(await validate('abcdefgh'))
})

test('上传设置只提交变动字段，保留其他字段的字节精度和原始规则', () => {
  const { uploadForm, buildUploadUpdate } = load('pages/admin/upload-setting/upload-payload.ts')
  const saved = uploadForm({
    maxFileUploads: 5,
    tusChunkSize: 1572864,
    tusMaxUploadSize: 1572864,
    onedriveChunkSize: 10485760,
    upyunChunkSize: 5242880,
    s3ChunkSize: 5767168,
    uploadIgnorePatterns: 'a\n\nb',
    tusStoragePath: '/tmp/uploads',
    tusUploadExpiration: 60000,
  })
  const draft = structuredClone(saved)
  draft.maxFileUploads = 6
  assert.deepEqual(buildUploadUpdate(draft, saved), { maxFileUploads: 6 })
  draft.maxFileUploads = 5
  assert.deepEqual(buildUploadUpdate(draft, saved), {})
  draft.tusMaxUploadSizeMB = 8
  draft.uploadIgnoreList = []
  draft.tusStoragePath = ''
  assert.deepEqual(buildUploadUpdate(draft, saved), {
    tusMaxUploadSize: 8388608,
    uploadIgnorePatterns: '',
    tusStoragePath: '',
  })
})

test('重新授权后用当前表单测试，普通编辑按存储源 ID 测试', async (t) => {
  const calls = []
  const { useStorageTestConnection } = load(
    'pages/admin/storage-edit/composables/useStorageTestConnection.ts',
    {
      './useStorageProbeRequest': load(
        'pages/admin/storage-edit/composables/useStorageProbeRequest.ts'
      ),
      '~/utils/http-error': load('utils/http-error.ts'),
      '~/api/admin/admin-storage': {
        testStorageConnectionByIdReq: async (id) => {
          calls.push(id)
          return { data: { success: true } }
        },
        testStorageConnectionReq: async (body) => {
          calls.push(body.type)
          return { data: { success: true } }
        },
      },
    },
    { useToast: () => ({}) }
  )
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const item = vue.ref({ id: 8, type: 'open115', storageSourceAllParam: {} })
  const probe = scope.run(() => useStorageTestConnection(item))
  await probe.testConnection()
  item.value.reauthorized = true
  assert.equal(probe.testState.value, 'changed')
  await probe.testConnection()
  assert.deepEqual(calls, [8, 'open115'])
})
