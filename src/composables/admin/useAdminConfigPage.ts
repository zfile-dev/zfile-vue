import { useRequest } from 'vue-request'
import type { Ref } from 'vue'
import { toRaw } from 'vue'
import { useAdminConfigStore } from '~/stores/admin-config'
import type { FormRefLike } from '~/types/form'
import { ConfigRefreshError, refreshAdminConfig } from '~/api/admin/config-state'
import useSnapshotDirty, { changedFields } from '~/composables/admin/useSnapshotDirty'

type LoadReq<T> = () => Promise<{ data: T }>
type SaveReq<T> = (_data: T | Record<string, unknown>) => Promise<unknown>

interface UseAdminConfigPageOptions<T> {
  cacheKey?: string
  partialForm?: boolean
  successMessage?: string | false
  afterLoad?: (_data: T) => T
  /** ready 从 false 变为 true 时，vue-request 会自动发起请求。 */
  ready?: Ref<boolean> | (() => boolean)
}

export default function useAdminConfigPage<T extends Record<string, unknown>>(
  loadReq: LoadReq<T>,
  saveReq?: SaveReq<T>,
  formRef?: Ref<FormRefLike | null>,
  options: UseAdminConfigPageOptions<T> = {}
) {
  const toast = useToast()
  const { cacheKey, successMessage = '保存成功', afterLoad, ready } = options

  const configData = ref<T | null>(null)
  const configStore = useAdminConfigStore()
  const refreshFailed = ref(false)
  const { dirty, markSaved, getSaved } = useSnapshotDirty(() => configData.value)

  const resetToSaved = () => {
    const saved = getSaved()
    if (!saved) return
    configData.value = saved
  }

  const applyConfig = (data: T, force = false) => {
    if (!force && dirty.value) return
    const cloned = structuredClone(toRaw(data))
    configData.value = afterLoad ? afterLoad(cloned) : cloned
    markSaved()
  }

  if (cacheKey) {
    watch(
      () => configStore.configs[cacheKey],
      (data) => {
        if (data) applyConfig(data as T)
      }
    )
  }

  const {
    loading: configLoading,
    error: configError,
    refresh: refreshConfig,
    refreshAsync,
  } = useRequest(loadReq, {
    ready,
    onSuccess(res: { data: T }) {
      applyConfig(res.data)
    },
  })

  const reloadConfig = async () => {
    const result = await refreshAsync()
    if (result) applyConfig(result.data, true)
  }

  const retryLoad = async () => {
    if (!refreshFailed.value) return refreshConfig()
    try {
      await refreshAdminConfig([reloadConfig])
      refreshFailed.value = false
    } catch {
      // 刷新失败由 refreshAdminConfig 提示，保留重试入口。
    }
  }

  const saveLoading = ref(false)
  const saveData = async (payload?: T | Record<string, unknown>): Promise<boolean> => {
    if (saveLoading.value || !saveReq || !configData.value || refreshFailed.value) return false
    const baseline = getSaved()
    const finalPayload =
      payload ??
      (options.partialForm && baseline
        ? changedFields(configData.value, baseline)
        : configData.value)
    if (options.partialForm && !Object.keys(finalPayload).length) return false
    saveLoading.value = true
    try {
      if (formRef?.value) {
        const valid = await new Promise<boolean>((resolve) => {
          formRef.value?.validate((checked) => resolve(checked))
        })
        if (!valid) return false
      }

      await saveReq(finalPayload)
      if (cacheKey && configStore.configs[cacheKey]) {
        applyConfig(configStore.configs[cacheKey] as T, true)
      } else {
        await reloadConfig()
      }
      if (successMessage !== false) toast.success(successMessage)
      return true
    } catch (error) {
      if (options.partialForm && error instanceof ConfigRefreshError) {
        refreshFailed.value = true
        markSaved()
        return false
      }
      throw error
    } finally {
      saveLoading.value = false
    }
  }

  return {
    configData,
    refreshFailed,
    configLoading,
    configError,
    retryLoad,
    reloadConfig,
    saveData,
    saveLoading,
    dirty,
    getSaved,
    resetToSaved,
  }
}
