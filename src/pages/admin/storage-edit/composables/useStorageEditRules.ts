import { computed, type Ref } from 'vue'
import type { FormItemRule } from 'element-plus'
import { createStorageKeyRule } from '~/composables/admin/storage/storage-key-rule'
import type { StorageSourceParam } from '../types'

export const useStorageEditRules = (
  currentEditStorageKey: Ref<string | null>,
  storageSourceParamList: Ref<StorageSourceParam[]>
) => {
  const manualRules: Record<string, FormItemRule[]> = {
    name: [{ required: true, message: '请输入存储源名称', trigger: 'change' }],
    key: [createStorageKeyRule({ currentKey: currentEditStorageKey })],
    mountPath: [
      {
        trigger: 'blur',
        validator: (_rule, value: string, callback) => {
          if (!value || value === '/') return callback()
          const invalid =
            !value.startsWith('/') ||
            value.length > 512 ||
            value.includes('\\') ||
            Array.from(value).some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127) ||
            value
              .slice(1)
              .split('/')
              .some((part) => !part || part !== part.trim() || part === '.' || part === '..')
          callback(
            invalid
              ? new Error('请填写以 / 开头的完整路径，目录名不能留空或使用 . 和 ..')
              : undefined
          )
        },
      },
    ],
    type: [{ required: true, message: '请选择存储策略' }],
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
        required: true,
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

  const rules = computed(() => {
    const result = { ...manualRules }
    for (const item of storageSourceParamList.value) {
      if (!item.required) continue
      const prop = `storageSourceAllParam.${item.key}`
      const validators = manualRules[prop] ?? []
      // 只有格式校验时，Element Plus 会为必填字段补上默认英文提示。
      if (validators.some((rule) => rule.required)) continue
      result[prop] = [{ required: true, message: `${item.name}不能为空` }, ...validators]
    }
    return result
  })

  return { rules }
}
