import { useRequest } from 'vue-request'
import type { Ref } from 'vue'
import { toRaw } from 'vue'
import { useAdminConfigStore } from '~/stores/admin-config'
import type { FormRefLike } from '~/types/form'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'

type LoadReq<T> = () => Promise<{ data: T }>
type SaveReq<T> = (_data: T | Record<string, unknown>) => Promise<unknown>

interface UseAdminConfigPageOptions<T> {
  cacheKey?: string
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
    refresh: retryLoad,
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

  const { loading: saveLoading, runAsync: saveConfig } = useRequest(
    async (payload: T | Record<string, unknown>) => {
      if (!saveReq) {
        return Promise.resolve()
      }
      return saveReq(payload)
    },
    {
      manual: true,
      onSuccess() {
        if (successMessage !== false) {
          toast.success(successMessage)
        }
      },
    }
  )

  const saveData = async (payload?: T | Record<string, unknown>): Promise<boolean> => {
    if (saveLoading.value) {
      return false
    }

    const finalPayload = payload ?? configData.value
    if (!finalPayload) {
      return false
    }

    if (formRef?.value) {
      const valid = await new Promise<boolean>((resolve) => {
        formRef.value?.validate((checked) => resolve(checked))
      })

      if (!valid) {
        return false
      }
    }

    await saveConfig(finalPayload)
    if (cacheKey && configStore.configs[cacheKey]) {
      applyConfig(configStore.configs[cacheKey] as T, true)
    } else {
      await reloadConfig()
    }
    return true
  }

  return {
    configData,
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
