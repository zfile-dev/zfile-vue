import type { FormItemRule } from 'element-plus'
import { toValue, type MaybeRefOrGetter } from 'vue'
import { existStorageKeyReq } from '~/api/admin/admin-storage'
import { constant } from '~/constant'

export const STORAGE_KEY_MAX_LENGTH = 64

export interface StorageKeyFormatOptions {
  label?: string
  allowedSystemNames?: string[]
}

export interface StorageKeyRuleOptions extends StorageKeyFormatOptions {
  currentKey?: MaybeRefOrGetter<string | null | undefined>
}

export const getStorageKeyFormatError = (
  value: string,
  { label = '存储源别名', allowedSystemNames = [] }: StorageKeyFormatOptions = {}
): string | undefined => {
  const normalized = value.trim().toLowerCase()
  if (!allowedSystemNames.includes(normalized) && constant.systemNames.includes(normalized)) {
    return '不可占用系统级名称，请修改。'
  }
  if (value.length > STORAGE_KEY_MAX_LENGTH) {
    return `${label}长度不能超过 ${STORAGE_KEY_MAX_LENGTH} 个字符。`
  }
  if (!/^[\w-]+$/.test(value)) {
    return '只允许使用字母、数字、下划线、横杠。'
  }
  return undefined
}

export const createStorageKeyRule = ({
  currentKey,
  label,
  allowedSystemNames,
}: StorageKeyRuleOptions = {}): FormItemRule => ({
  validator: (_rule, value: string | null | undefined, callback) => {
    if (value === undefined || value === null || value === '') {
      callback()
      return
    }
    const formatError = getStorageKeyFormatError(value, { label, allowedSystemNames })
    if (formatError) {
      callback(new Error(formatError))
      return
    }
    if (toValue(currentKey) === value) {
      callback()
      return
    }
    existStorageKeyReq({ storageKey: value }).then(
      (res) => callback(res.data ? new Error('该存储源别名已存在，请修改。') : undefined),
      () => callback(new Error('暂时无法校验存储源别名，请稍后重试。'))
    )
  },
})
