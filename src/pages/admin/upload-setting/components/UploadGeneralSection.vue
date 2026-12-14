<template>
  <AdminSettingGroup
    id="upload-setting-general"
    variant="card"
    :hue="UPLOAD_SECTION_HUES['upload-setting-general']"
    :icon="ArrowUpTrayIcon"
    title="通用"
    :changed-count="changes.sectionChanged('upload-setting-general')"
  >
    <AdminSettingRow
      title="最大同时上传文件数"
      label-for="upload-setting-max-file-uploads"
      control-width="sm"
      v-bind="changes.rowBinding('maxFileUploads')"
    >
      <el-input-number
        id="upload-setting-max-file-uploads"
        v-model="config.maxFileUploads"
        :min="1"
        :precision="0"
        :controls="false"
        align="left"
        class="!w-full"
      >
        <template #suffix>个文件</template>
      </el-input-number>
    </AdminSettingRow>

    <AdminSettingRow
      title="忽略上传文件"
      control-width="lg"
      v-bind="changes.rowBinding('ignoreList')"
    >
      <template #description>
        上传时自动跳过，支持 <code class="code">*</code> 通配符。输入规则后按回车确认。
      </template>
      <TagInput
        v-model="config.uploadIgnoreList"
        input-label="忽略上传文件规则"
        placeholder="+ 添加规则"
        :parse-input="parseUploadIgnoreInput"
        class="w-full"
      />
      <template #extra>
        <el-dropdown
          trigger="click"
          placement="bottom-start"
          :hide-on-click="false"
          @command="addPreset"
        >
          <el-button size="small">
            常用规则
            <i-heroicons-chevron-down
              class="ml-1 h-3.5 w-3.5 text-placeholder"
              aria-hidden="true"
            />
          </el-button>
          <template #dropdown>
            <el-dropdown-menu class="w-[26rem] max-w-[calc(100vw_-_2rem)]">
              <li class="px-4 pb-1 pt-1.5 text-xs text-secondary" role="presentation">
                系统自动生成的文件，通常不需要上传
              </li>
              <el-dropdown-item
                v-for="preset in ignorePresets"
                :key="preset.pattern"
                :command="preset.pattern"
                :disabled="isAdded(preset.pattern)"
                class="whitespace-normal !leading-normal"
              >
                <div
                  class="grid w-full grid-cols-[6.5rem_minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 py-1"
                >
                  <code class="text-sm text-primary">{{ preset.pattern }}</code>
                  <span class="text-sm text-regular">{{ preset.label }}</span>
                  <span
                    class="row-span-2 self-center text-xs"
                    :class="isAdded(preset.pattern) ? 'text-zp' : 'text-secondary'"
                  >
                    {{ isAdded(preset.pattern) ? '✓ 已添加' : '+ 添加' }}
                  </span>
                  <span class="col-start-2 text-xs leading-5 text-secondary">
                    {{ preset.description }}
                  </span>
                </div>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </template>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import ArrowUpTrayIcon from '~icons/heroicons/arrow-up-tray'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import TagInput from '~/components/admin/shared/TagInput.vue'
import {
  UPLOAD_SECTION_HUES,
  useUploadFieldChanges,
  type UploadSettingForm,
} from '../upload-fields'

const config = defineModel<UploadSettingForm>('config', { required: true })
const changes = useUploadFieldChanges()

const ignorePresets = [
  {
    pattern: '.DS_Store',
    label: 'macOS 文件夹显示设置',
    description: 'macOS 在打开过的文件夹里自动生成，记录图标位置和视图方式。',
  },
  {
    pattern: '._*',
    label: 'macOS 扩展属性副本',
    description:
      'macOS 往 U 盘、NAS 等非苹果磁盘复制文件时生成的同名副本，如 photo.jpg 旁边的 ._photo.jpg。',
  },
  {
    pattern: 'Thumbs.db',
    label: 'Windows 缩略图缓存',
    description: 'Windows 资源管理器为图片文件夹生成的缩略图缓存。',
  },
  {
    pattern: 'desktop.ini',
    label: 'Windows 文件夹设置',
    description: 'Windows 记录文件夹图标、显示名称等设置的隐藏文件。',
  },
]

const isAdded = (pattern: string) => config.value.uploadIgnoreList.includes(pattern)

const addPreset = (pattern: string) => {
  if (isAdded(pattern)) return
  config.value.uploadIgnoreList = [...config.value.uploadIgnoreList, pattern]
}

const parseUploadIgnoreInput = (value: string) =>
  value
    .split(/[\n,，]+/)
    .map((item) => item.trim())
    .filter(Boolean)
</script>
