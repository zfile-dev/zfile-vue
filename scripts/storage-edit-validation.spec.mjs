import { afterEach, expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import { ElForm, ElFormItem } from 'element-plus'
import { isMobile } from '~/utils/models/window'
import { useStorageEditWizard } from '~/pages/admin/storage-edit/composables/useStorageEditWizard'

vi.mock('~/utils/models/window', () => ({ isMobile: { value: false } }))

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
