<template>
  <AdminSettingGroup
    id="upload-setting-direct"
    variant="card"
    :hue="UPLOAD_SECTION_HUES['upload-setting-direct']"
    :icon="CloudIcon"
    title="云存储直传"
    :changed-count="changes.sectionChanged('upload-setting-direct')"
  >
    <AdminSettingRow
      title="分片大小"
      description="浏览器把文件分片直接传到存储时，每片的大小。"
      control-width="lg"
      v-bind="changes.rowBinding('directChunk')"
    >
      <div class="grid w-full grid-cols-3 gap-2">
        <div
          class="min-w-0"
          :class="{
            'zf-admin-setting-row__field--invalid': !!changes.errorOf('onedriveChunkSizeMB'),
          }"
        >
          <label for="upload-setting-onedrive-chunk" class="mb-1 block text-xs text-secondary">
            OneDrive
          </label>
          <el-input-number
            id="upload-setting-onedrive-chunk"
            v-model="config.onedriveChunkSizeMB"
            :min="1"
            :precision="0"
            :controls="false"
            align="left"
            class="!w-full"
          >
            <template #suffix>MB</template>
          </el-input-number>
        </div>
        <div
          class="min-w-0"
          :class="{ 'zf-admin-setting-row__field--invalid': !!changes.errorOf('s3ChunkSizeMB') }"
        >
          <label for="upload-setting-s3-chunk" class="mb-1 block text-xs text-secondary">
            S3 及兼容
          </label>
          <el-input-number
            id="upload-setting-s3-chunk"
            v-model="config.s3ChunkSizeMB"
            :min="5"
            :precision="0"
            :controls="false"
            align="left"
            class="!w-full"
          >
            <template #suffix>MB</template>
          </el-input-number>
        </div>
        <div
          class="min-w-0"
          :class="{
            'zf-admin-setting-row__field--invalid': !!changes.errorOf('upyunChunkSizeMB'),
          }"
        >
          <label for="upload-setting-upyun-chunk" class="mb-1 block text-xs text-secondary">
            又拍云
          </label>
          <el-input-number
            id="upload-setting-upyun-chunk"
            v-model="config.upyunChunkSizeMB"
            :min="1"
            :precision="0"
            :controls="false"
            align="left"
            class="!w-full"
          >
            <template #suffix>MB</template>
          </el-input-number>
        </div>
      </div>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import CloudIcon from '~icons/heroicons/cloud'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import {
  UPLOAD_SECTION_HUES,
  useUploadFieldChanges,
  type UploadSettingForm,
} from '../upload-fields'

const config = defineModel<UploadSettingForm>('config', { required: true })
const changes = useUploadFieldChanges()
</script>
