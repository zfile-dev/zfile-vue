<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="loading && !hasSaved"
      :groups="[{ rows: ['input', 'block'] }, { rows: 3 }, { rows: 1 }]"
      save-bar
    >
      <AdminPageHeader :title="PAGE_TITLE" />
    </AdminSettingSkeleton>
    <ZEmptyState
      v-else-if="loadFailed && !hasSaved"
      illustration="error"
      label="上传设置加载失败"
      data-testid="admin-upload-load-failed"
    >
      <el-button class="mt-3" @click="loadUploadConfig">重新加载</el-button>
    </ZEmptyState>
    <AdminSettingLayout
      v-show="hasSaved"
      :show-save-button="hasSaved"
      show-reset-button
      :save-loading="saveLoading"
      :save-dirty="dirty"
      :save-error-count="validation.errorCount.value"
      save-button-text="保存上传设置"
      @reset="resetToSaved"
      @save="saveUploadSetting"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <div class="space-y-8">
        <UploadGeneralSection v-model:config="form" />
        <RelayUploadSection v-model:config="form" :storage-status="tusStorageStatus" />
        <DirectUploadSection v-model:config="form" />
      </div>
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import useSaveValidation from '~/composables/admin/useSaveValidation'
import UploadGeneralSection from './components/UploadGeneralSection.vue'
import RelayUploadSection from './components/RelayUploadSection.vue'
import DirectUploadSection from './components/DirectUploadSection.vue'
import {
  provideUploadFieldChanges,
  UPLOAD_ROW_FIELDS,
  UPLOAD_SECTION_ROWS,
  type UploadFieldName,
  type UploadSettingForm,
} from './upload-fields'
import {
  getTusStorageStatusReq,
  loadUploadConfigReq,
  updateUploadSettingReq,
} from '~/api/admin/admin-setting'
import type { TusStorageStatusVO, UploadConfigVO } from '~/types/admin-setting'

const MB = 1024 * 1024

const PAGE_TITLE = '上传设置'

const toast = useToast()

const tusStorageStatus = ref<TusStorageStatusVO | null>(null)
const loading = ref(true)
const loadFailed = ref(false)
const saveLoading = ref(false)

const form = reactive<UploadSettingForm>({
  maxFileUploads: 5,
  uploadIgnoreList: [],
  tusChunkSizeMB: 40,
  onedriveChunkSizeMB: 10,
  s3ChunkSizeMB: 5,
  upyunChunkSizeMB: 5,
  tusStoragePath: '',
  tusUploadExpiration: 0,
  tusMaxUploadSizeMB: 10240,
})

const { dirty, hasSaved, markSaved, getSaved } = useSnapshotDirty(() => form, {
  paused: loading,
})

const validation = useSaveValidation<UploadFieldName>(() => {
  const errors: Partial<Record<UploadFieldName, string>> = {}
  const atLeast = (value: number | null, min: number) => value != null && value >= min
  if (!atLeast(form.maxFileUploads, 1)) errors.maxFileUploads = '至少为 1。'
  if (!atLeast(form.tusChunkSizeMB, 1)) errors.tusChunkSizeMB = '每片大小至少为 1 MB。'
  if (!atLeast(form.tusMaxUploadSizeMB, 1)) errors.tusMaxUploadSizeMB = '单文件上限至少为 1 MB。'
  if (!atLeast(form.onedriveChunkSizeMB, 1)) errors.onedriveChunkSizeMB = 'OneDrive 至少为 1 MB。'
  if (!atLeast(form.s3ChunkSizeMB, 5)) errors.s3ChunkSizeMB = 'S3 及兼容至少为 5 MB。'
  if (!atLeast(form.upyunChunkSizeMB, 1)) errors.upyunChunkSizeMB = '又拍云至少为 1 MB。'
  return errors
})

const fieldChanges = useSettingFieldChanges(form, getSaved, UPLOAD_ROW_FIELDS)
provideUploadFieldChanges({
  rowState: fieldChanges.rowBinding,
  sections: UPLOAD_SECTION_ROWS,
  rowError: (name) =>
    UPLOAD_ROW_FIELDS[name]
      .map((field) => validation.errorOf(field))
      .filter(Boolean)
      .join(' '),
  errorOf: validation.errorOf,
})

const toMB = (bytes: number, fallback: number, min = 1) => {
  const value = Number(bytes)
  return !Number.isNaN(value) && value > 0 ? Math.max(min, Math.round(value / MB)) : fallback
}

const applyConfig = (data: UploadConfigVO) => {
  Object.assign(form, {
    maxFileUploads: data.maxFileUploads,
    uploadIgnoreList: (data.uploadIgnorePatterns || '').split('\n').filter(Boolean),
    tusChunkSizeMB: toMB(data.tusChunkSize, 40),
    onedriveChunkSizeMB: toMB(data.onedriveChunkSize, 10),
    s3ChunkSizeMB: toMB(data.s3ChunkSize, 5, 5),
    upyunChunkSizeMB: toMB(data.upyunChunkSize, 5),
    tusStoragePath: data.tusStoragePath || '',
    tusUploadExpiration: data.tusUploadExpiration,
    tusMaxUploadSizeMB: toMB(data.tusMaxUploadSize, 10240),
  })
}

const buildPayload = (): UploadConfigVO => ({
  maxFileUploads: form.maxFileUploads ?? 1,
  uploadIgnorePatterns: form.uploadIgnoreList.join('\n'),
  tusChunkSize: (form.tusChunkSizeMB ?? 1) * MB,
  onedriveChunkSize: (form.onedriveChunkSizeMB ?? 1) * MB,
  s3ChunkSize: (form.s3ChunkSizeMB ?? 5) * MB,
  upyunChunkSize: (form.upyunChunkSizeMB ?? 1) * MB,
  tusStoragePath: form.tusStoragePath,
  tusUploadExpiration: form.tusUploadExpiration,
  tusMaxUploadSize: (form.tusMaxUploadSizeMB ?? 1) * MB,
})

const loadTusStorageStatus = async () => {
  try {
    const res = await getTusStorageStatusReq()
    tusStorageStatus.value = res.data as TusStorageStatusVO
  } catch (err) {
    console.error('[UploadSetting] 检查上传缓存目录失败:', err)
  }
}

const loadUploadConfig = async () => {
  loading.value = true
  loadFailed.value = false
  try {
    const res = await loadUploadConfigReq()
    applyConfig(res.data as UploadConfigVO)
    markSaved()
    loadTusStorageStatus()
  } catch (err) {
    loadFailed.value = true
    console.error('[UploadSetting] 加载上传配置失败:', err)
  } finally {
    loading.value = false
  }
}

const resetToSaved = () => {
  const saved = getSaved()
  if (!saved) return
  Object.assign(form, saved)
  validation.reset()
  toast.info('已恢复为保存前状态')
}

const saveUploadSetting = async () => {
  if (saveLoading.value || !validation.validate()) return

  saveLoading.value = true
  try {
    await updateUploadSettingReq(buildPayload())
    await loadUploadConfig()
    toast.success('上传设置已保存')
  } catch (err) {
    console.error('[UploadSetting] 保存上传设置失败:', err)
  } finally {
    saveLoading.value = false
  }
}

useUnsavedChangesGuard(dirty, { saving: saveLoading, loading, save: () => saveUploadSetting() })

onMounted(() => {
  loadUploadConfig()
})
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 上传设置
</route>
