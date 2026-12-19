import { computed, onMounted, ref } from 'vue'
import { ConfigRefreshError, refreshAdminConfig } from '~/api/admin/config-state'
import useSnapshotDirty from './useSnapshotDirty'
import useUnsavedChangesGuard from './useUnsavedChangesGuard'

interface SettingsFormOptions<T extends object> {
  draft: () => T
  load: () => Promise<void>
  save: (saved: T, reload: () => Promise<void>) => Promise<unknown>
  validate?: () => boolean | Promise<boolean>
  blocked?: () => boolean
  restore?: (saved: T) => void
  afterReset?: () => void
  onWriteError?: () => void
  successMessage: string
}

export default function useAdminSettingsForm<T extends object>(options: SettingsFormOptions<T>) {
  const toast = useToast()
  const loading = ref(true)
  const saving = ref(false)
  const loadError = ref<'initial' | 'refresh' | null>(null)
  const snapshot = useSnapshotDirty(options.draft)
  const saved = computed(snapshot.getSaved)
  const dirty = computed(() => !loadError.value && snapshot.dirty.value)
  const saveDisabled = computed(
    () => !saved.value || !!loadError.value || loading.value || !!options.blocked?.()
  )

  const load = async () => {
    await options.load()
    snapshot.markSaved()
  }

  const loadPage = async () => {
    loading.value = true
    try {
      if (loadError.value === 'refresh') await refreshAdminConfig([load])
      else await load()
      loadError.value = null
    } catch (error) {
      loadError.value = error instanceof ConfigRefreshError ? 'refresh' : 'initial'
    } finally {
      loading.value = false
    }
  }

  const resetToSaved = () => {
    const baseline = snapshot.getSaved()
    if (!baseline || saving.value || loading.value) return
    if (options.restore) options.restore(baseline)
    else Object.assign(options.draft(), baseline)
    options.afterReset?.()
    toast.info('已恢复为保存前状态')
  }

  const handleSave = async () => {
    const baseline = saved.value
    if (saving.value || saveDisabled.value || !dirty.value || !baseline) return false
    saving.value = true
    try {
      if (options.validate && !(await options.validate())) return false
      await options.save(baseline, load)
      toast.success(options.successMessage)
      return true
    } catch (error) {
      if (error instanceof ConfigRefreshError) loadError.value = 'refresh'
      else options.onWriteError?.()
      return false
    } finally {
      saving.value = false
    }
  }

  const retryLoad = () => {
    if (!loading.value && !saving.value && loadError.value) return loadPage()
  }
  onMounted(loadPage)
  useUnsavedChangesGuard(dirty, { loading, saving, saveDisabled, save: handleSave })
  return {
    loading,
    saving,
    dirty,
    saved,
    getSaved: snapshot.getSaved,
    hasSaved: snapshot.hasSaved,
    loadError,
    retryLoad,
    resetToSaved,
    handleSave,
    saveDisabled,
  }
}
