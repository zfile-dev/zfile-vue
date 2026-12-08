import { ref, watch, type Ref } from 'vue'
import type { FormRules } from 'element-plus'
import { createStorageKeyRule } from '~/composables/admin/storage/storage-key-rule'
import type { StorageSourceParam } from '../types'

export const useStorageEditRules = (
  currentEditStorageKey: Ref<string | null>,
  storageSourceParamList: Ref<StorageSourceParam[]>
) => {
  // 手工校验优先于服务端 required，防止重建规则时覆盖路径等自定义校验。
  const manualRules: FormRules = {
    name: [{ required: true, message: '请输入存储源名称', trigger: 'change' }],
    key: [createStorageKeyRule({ currentKey: currentEditStorageKey })],
    type: [{ required: true, message: '存储策略不能为空' }],
    'storageSourceAllParam.url': [
      {
        type: 'url',
        message: '请输入正确的地址，需以 http:// 或 https:// 开头',
      },
    ],
    'storageSourceAllParam.domain': [
      {
        type: 'url',
        message: '请输入正确的域名，需以 http:// 或 https:// 开头',
      },
      {
        validator: (_rule, value: string, callback) => {
          if (value === undefined || value === null || value === '') {
            callback()
            return
          }

          if (window.location.protocol === 'https:' && value.indexOf('http://') === 0) {
            callback(
              new Error(
                '当前站点使用 HTTPS，受浏览器限制，此处也必须使用 HTTPS，否则可能无法使用。'
              )
            )
            return
          }

          callback()
        },
      },
    ],
    'storageSourceAllParam.endPointScheme': [
      {
        validator: (_rule, value: string, callback) => {
          if (value === undefined || value === null || value === '') {
            callback()
            return
          }

          if (window.location.protocol === 'https:' && value === 'http') {
            callback(
              new Error(
                '当前站点使用 HTTPS，受浏览器限制，此处也必须使用 HTTPS，否则可能无法使用。'
              )
            )
            return
          }

          callback()
        },
      },
    ],
    'storageSourceAllParam.filePath': [
      {
        validator: (_rule, value: string, callback) => {
          if (value === undefined || value === null || value === '') {
            callback(new Error('本地存储路径不能为空'))
            return
          }

          const isLinuxAbsolutePath = /^\/.*/.test(value)
          const isWindowsAbsolutePath = /^[a-zA-Z]:.*/.test(value)
          if (!isLinuxAbsolutePath && !isWindowsAbsolutePath) {
            callback(new Error('本地存储路径必须是绝对路径，Linux 以 / 开头，Windows 以盘符开头'))
            return
          }

          callback()
        },
      },
    ],
    'storageSourceAllParam.bucketName': [
      {
        required: true,
        message: '请选择存储器列表',
      },
    ],
  }

  const rules = ref<FormRules>({ ...manualRules })

  watch(
    () => storageSourceParamList.value,
    (newVal) => {
      if (!newVal) return
      const dynamicRules = newVal.reduce<FormRules>((acc, item) => {
        if (!item.required) return acc
        const prop = `storageSourceAllParam.${item.key}`
        if (prop in manualRules) return acc
        acc[prop] = [{ required: true, message: `${item.name}不能为空` }]
        return acc
      }, {})
      rules.value = { ...dynamicRules, ...manualRules }
    }
  )

  return { rules }
}
