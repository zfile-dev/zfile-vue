import { computed, ref, type Ref } from 'vue'
import { testStorageConnectionByIdReq, testStorageConnectionReq } from '~/api/admin/admin-storage'
import { getErrorMessage } from '~/utils/http-error'
import type { StorageItem } from '../types'

import { useStorageProbeRequest } from './useStorageProbeRequest'

export type ConnectionTestState = 'idle' | 'changed' | 'testing' | 'success' | 'failed'

export interface ConnectionTestResult {
  success: boolean
  message: string
  costMs: number
}

/** 多吉云无法在保存前探测连接 */
export const PROBE_UNSUPPORTED_STORAGE_TYPES = ['doge']

export const isConnectionProbeUnsupported = (type?: string): boolean =>
  !!type && PROBE_UNSUPPORTED_STORAGE_TYPES.includes(type)

export const useStorageTestConnection = (storageItem: Ref<StorageItem>) => {
  const toast = useToast()

  const testState = ref<ConnectionTestState>('idle')
  const testResult = ref<ConnectionTestResult | null>(null)
  const testLoading = computed(() => testState.value === 'testing')

  const { begin, reset } = useStorageProbeRequest(storageItem, () => {
    if (testState.value !== 'idle') testState.value = 'changed'
    testResult.value = null
  })

  const resetTest = () => {
    reset()
    testState.value = 'idle'
  }

  const testConnection = async () => {
    const type = storageItem.value.type
    if (!type) {
      toast.warning('请先选择存储源类型')
      return
    }
    if (isConnectionProbeUnsupported(type)) {
      toast.warning('该存储类型暂不支持连接测试，请完成配置并保存后验证')
      return
    }

    const current = begin()
    testState.value = 'testing'
    try {
      const storageId = storageItem.value.id
      const body = {
        type,
        storageSourceAllParam: storageItem.value.storageSourceAllParam || {},
      }
      // 编辑模式按 storageId 测试: 后端先刷新 OAuth token 再校验, 避免回显占位/过期 token 导致 401
      const res: any = storageId
        ? await testStorageConnectionByIdReq(storageId, body)
        : await testStorageConnectionReq(body)
      if (!current()) return
      const result = res?.data
      const ok = !!result?.success
      testResult.value = {
        success: ok,
        message: result?.message || (ok ? '连接成功' : '未知错误'),
        costMs: result?.costMs ?? 0,
      }
      testState.value = ok ? 'success' : 'failed'
    } catch (error) {
      if (!current()) return
      testResult.value = {
        success: false,
        message: getErrorMessage(error, '测试请求失败'),
        costMs: 0,
      }
      testState.value = 'failed'
    }
  }

  return { testConnection, testLoading, testState, testResult, resetTest }
}
