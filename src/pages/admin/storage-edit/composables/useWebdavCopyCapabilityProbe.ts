import { ref, type Ref } from 'vue'
import {
  probeWebdavCopyCapabilityByIdReq,
  probeWebdavCopyCapabilityReq,
} from '~/api/admin/admin-storage'
import { getErrorMessage } from '~/utils/http-error'
import MessageBox from '~/components/messageBox/messageBox'
import type { StorageItem } from '../types'

import { useStorageProbeRequest } from './useStorageProbeRequest'

interface WebdavCopyCapabilityResult {
  success: boolean
  message: string
  recommendedFallbackLevel?: string
  cleanupSuccess: boolean
  costMs: number
}

export const useWebdavCopyCapabilityProbe = (storageItem: Ref<StorageItem>) => {
  const toast = useToast()
  const probeLoading = ref(false)

  const { begin } = useStorageProbeRequest(storageItem, () => {
    probeLoading.value = false
  })

  const probeCopyCapability = async () => {
    if (storageItem.value.type !== 'webdav' || probeLoading.value) return
    const current = begin()

    try {
      await MessageBox.confirm(
        '探测会在 WebDAV 基路径内创建几个字节的临时文件和目录，完成后立即清理。是否继续？',
        '探测复制能力',
        {
          type: 'warning',
          confirmButtonText: '开始探测',
          cancelButtonText: '取消',
        }
      )
    } catch {
      return
    }

    if (!current()) return
    probeLoading.value = true
    try {
      const body = {
        type: storageItem.value.type,
        storageSourceAllParam: storageItem.value.storageSourceAllParam || {},
      }
      const storageId = storageItem.value.id
      const res: any = storageId
        ? await probeWebdavCopyCapabilityByIdReq(storageId, body)
        : await probeWebdavCopyCapabilityReq(body)
      if (!current()) return
      const result = res?.data as WebdavCopyCapabilityResult | undefined
      if (!result?.success || !result.recommendedFallbackLevel) {
        toast.error(result?.message || '复制能力探测失败')
        return
      }

      storageItem.value.storageSourceAllParam ||= {}
      storageItem.value.storageSourceAllParam.copyFallbackLevel = result.recommendedFallbackLevel
      toast.success(`${result.message}，已填入建议回退级别（${result.costMs} ms）`)
    } catch (error) {
      if (current()) toast.error(getErrorMessage(error, '复制能力探测请求失败'))
    } finally {
      if (current()) probeLoading.value = false
    }
  }

  return { probeCopyCapability, probeLoading }
}
