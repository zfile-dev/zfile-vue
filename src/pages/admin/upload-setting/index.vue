<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="loading"
      :groups="[{ rows: ['input', 'block'] }, { rows: 3 }, { rows: 1 }]"
      save-bar
    >
      <AdminPageHeader :title="PAGE_TITLE" />
    </AdminSettingSkeleton>
    <AdminConfigLoadError
      v-else-if="loadError"
      data-testid="admin-upload-load-failed"
      :title="PAGE_TITLE"
      :refresh="loadError === 'refresh'"
      @retry="retryLoad"
    />
    <AdminSettingLayout
      v-else
      show-save-button
      show-reset-button
      :save-loading="saving"
      :save-dirty="dirty"
      :save-error-count="validation.errorCount.value"
      save-button-text="保存上传设置"
      @reset="resetToSaved"
      @save="handleSave"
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
import AdminConfigLoadError from '~/components/admin/shared/AdminConfigLoadError.vue'
import useAdminSettingsForm from '~/composables/admin/useAdminSettingsForm'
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
import type { TusStorageStatusVO } from '~/types/admin-setting'
import { buildUploadUpdate, uploadForm } from './upload-payload'

const PAGE_TITLE = '上传设置'

const tusStorageStatus = ref<TusStorageStatusVO | null>(null)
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

const { loading, saving, dirty, getSaved, loadError, retryLoad, resetToSaved, handleSave } =
  useAdminSettingsForm({
    draft: () => form,
    successMessage: '上传设置已保存',
    load: async () => {
      const res = await loadUploadConfigReq()
      Object.assign(form, uploadForm(res.data))
      void loadTusStorageStatus()
    },
    validate: () => validation.validate(),
    afterReset: () => validation.reset(),
    save: (saved, reload) => updateUploadSettingReq(buildUploadUpdate(form, saved), reload),
  })

const validation = useSaveValidation<UploadFieldName>(() => {
  const errors: Partial<Record<UploadFieldName, string>> = {}
  const saved = getSaved()
  if (!saved) return errors
  const check = (
    key: Exclude<UploadFieldName, 'uploadIgnoreList' | 'tusStoragePath'>,
    min: number,
    max: number,
    message: string
  ) => {
    const value = form[key]
    if (
      value !== saved[key] &&
      (!Number.isSafeInteger(value) || value == null || value < min || value > max)
    )
      errors[key] = message
  }
  check('maxFileUploads', 1, 2147483647, '同时上传文件数须为正整数，最多 2147483647。')
  check('tusUploadExpiration', 1, Number.MAX_SAFE_INTEGER, '上传会话有效期必须大于 0。')
  check(
    'tusMaxUploadSizeMB',
    1,
    Math.floor(Number.MAX_SAFE_INTEGER / 1048576),
    '单文件上限须为正整数，最多 8589934591 MB。'
  )
  for (const key of [
    'tusChunkSizeMB',
    'onedriveChunkSizeMB',
    'upyunChunkSizeMB',
    's3ChunkSizeMB',
  ] as const) {
    const min = key === 's3ChunkSizeMB' ? 5 : 1
    check(key, min, 2047, `分片大小须为 ${min} 到 2047 MB 之间的整数。`)
  }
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

const loadTusStorageStatus = async () => {
  try {
    const res = await getTusStorageStatusReq()
    tusStorageStatus.value = res.data as TusStorageStatusVO
  } catch (err) {
    console.error('[UploadSetting] 检查上传缓存目录失败:', err)
  }
}
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 上传设置
</route>
