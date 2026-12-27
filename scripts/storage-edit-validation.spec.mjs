import { createRequire } from 'node:module'
import { afterEach, expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { isMobile } from '~/utils/models/window'
import { useStorageEditRules } from '~/pages/admin/storage-edit/composables/useStorageEditRules'
import { useStorageEditWizard } from '~/pages/admin/storage-edit/composables/useStorageEditWizard'

vi.mock('~/api/admin/admin-storage', () => ({ existStorageKeyReq: vi.fn() }))
vi.mock('~/utils/models/window', () => ({ isMobile: { value: false } }))

// Node 直载 ESM 时无法正确解析 async-validator 的默认导出，使用组件库的 CommonJS 入口。
const { ElForm, ElFormItem } = createRequire(import.meta.url)('element-plus')

let wrapper
afterEach(() => {
  wrapper.unmount()
  isMobile.value = false
})

async function setupWizard() {
  wrapper = mount(
    {
      components: { ElForm, ElFormItem },
      setup() {
        const storageEditForm = ref()
        const storageItem = ref({ name: '', key: '', type: '' })
        const wizard = useStorageEditWizard({
          storageEditForm,
          storageItem,
          storageSourceParamList: ref([]),
          fieldShowMap: ref({}),
          isEditMode: ref(false),
        })
        return { ...wizard, storageEditForm, storageItem, showName: ref(false), showKey: ref(true) }
      },
      template: `
      <el-form ref="storageEditForm" :model="storageItem">
        <el-form-item v-if="showName" prop="name" error="请填写"><input name="name" /></el-form-item>
        <el-form-item v-if="showKey" prop="key" error="请填写"><input name="key" /></el-form-item>
        <el-form-item prop="type" error="请填写"><button type="button">选择策略</button></el-form-item>
      </el-form>`,
    },
    { attachTo: document.body }
  )
  wrapper.vm.showName = true
  await nextTick()
  for (const field of wrapper.vm.storageEditForm.fields) field.$el.scrollIntoView = vi.fn()
  return wrapper.vm
}

test('后挂载的首项仍按页面顺序定位，逐项循环，重新校验从首项开始', async () => {
  const wizard = await setupWizard()
  wizard.handleValidationFailure()
  await nextTick()
  expect(wizard.errorCount).toBe(3)
  expect(document.activeElement.name).toBe('name')
  expect(wizard.storageEditForm.getField('name').$el.scrollIntoView).toHaveBeenCalledTimes(1)

  await wizard.locateNextError()
  expect(document.activeElement.name).toBe('key')
  await wizard.locateNextError()
  expect(document.activeElement).toBe(wrapper.get('button').element)
  await wizard.locateNextError()
  expect(document.activeElement.name).toBe('name')
  await wizard.locateNextError()
  wizard.handleValidationFailure()
  await nextTick()
  expect(document.activeElement.name).toBe('name')
})

test('修正和隐藏字段后更新错误数，移动端定位不唤起键盘', async () => {
  isMobile.value = true
  const wizard = await setupWizard()
  wizard.handleValidationFailure()
  await nextTick()
  expect(document.activeElement).toBe(document.body)
  expect(wizard.storageEditForm.getField('name').$el.scrollIntoView).toHaveBeenCalledWith({
    block: 'start',
    behavior: 'smooth',
  })
  wizard.storageEditForm.clearValidate('name')
  expect(wizard.errorCount).toBe(2)
  await wizard.locateNextError()
  expect(wizard.storageEditForm.getField('key').$el.scrollIntoView).toHaveBeenCalledOnce()
  wizard.showKey = false
  await nextTick()
  expect(wizard.errorCount).toBe(1)
  wizard.storageEditForm.clearValidate()
  expect(wizard.errorCount).toBe(0)
})

test('存储源必填提示使用当前字段名称，保留专用提示和格式校验', async () => {
  wrapper = mount({
    components: { ElForm, ElFormItem },
    setup() {
      const params = ref([])
      const { rules } = useStorageEditRules(ref(null), params)
      return { params, rules, form: ref(), model: ref({ storageSourceAllParam: {} }) }
    },
    template: `
      <el-form ref="form" :model="model" :rules="rules" :validate-on-rule-change="false">
        <el-form-item v-for="param in params" :key="param.key"
          :prop="'storageSourceAllParam.' + param.key" :required="param.required" />
      </el-form>`,
  })
  const { form, model } = wrapper.vm
  wrapper.vm.params = [
    { key: 'url', name: 'WebDAV地址', required: true },
    { key: 'endPointScheme', name: 'EndPoint 协议', required: true },
    { key: 'accessKey', name: 'AccessKey', required: true },
    { key: 'bucketName', name: '存储空间名称', required: true },
    { key: 'filePath', name: '文件路径', required: true },
    { key: 'domain', name: '加速域名', required: false },
  ]
  await nextTick()
  await expect(form.validate()).rejects.toMatchObject({
    'storageSourceAllParam.url': [{ message: 'WebDAV地址不能为空' }],
    'storageSourceAllParam.endPointScheme': [{ message: 'EndPoint 协议不能为空' }],
    'storageSourceAllParam.accessKey': [{ message: 'AccessKey不能为空' }],
    'storageSourceAllParam.bucketName': [{ message: '请选择存储器列表' }],
    'storageSourceAllParam.filePath': [{ message: '本地存储路径不能为空' }],
  })
  await expect(form.validateField('storageSourceAllParam.domain')).resolves.toBe(true)

  wrapper.vm.params = [{ key: 'url', name: 'CloudDrive2 地址', required: true }]
  model.storageSourceAllParam.url = ''
  await nextTick()
  await expect(form.validateField('storageSourceAllParam.url')).rejects.toMatchObject({
    'storageSourceAllParam.url': [{ message: 'CloudDrive2 地址不能为空' }],
  })

  model.storageSourceAllParam.url = 'invalid'
  await expect(form.validateField('storageSourceAllParam.url')).rejects.toMatchObject({
    'storageSourceAllParam.url': [{ message: '请输入正确的地址，需以 http:// 或 https:// 开头' }],
  })
})
