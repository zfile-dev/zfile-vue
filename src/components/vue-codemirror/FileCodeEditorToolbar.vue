<template>
  <div
    class="toolbar zf-editor__toolbar relative z-10 border-b border-border-light bg-surface py-3 shadow-sm"
  >
    <div class="flex min-w-0 items-center justify-between gap-3">
      <div class="flex min-w-0 items-center gap-3">
        <div class="zf-icon-tile zf-icon-tile--primary h-9 w-9 lg:h-11 lg:w-11">
          <FileTypeIcon :name="fileIconSvgName" class="h-5 w-5 lg:h-6 lg:w-6" />
        </div>
        <div class="flex min-w-0 flex-col space-y-0.5">
          <h3
            class="truncate text-sm font-bold leading-tight tracking-tight text-primary lg:text-base"
            :title="fileName"
          >
            {{ fileName }}
          </h3>
          <div class="flex items-center gap-2 overflow-hidden" :title="fileInfoTitle">
            <span class="truncate text-xs font-medium text-secondary"
              >后缀：{{ fileSuffixText }}</span
            >
            <span class="text-xs text-placeholder">|</span>
            <span class="truncate text-xs font-medium text-secondary"
              >大小：{{ fileSizeText }}</span
            >
          </div>
        </div>
      </div>

      <el-popover
        placement="bottom-end"
        :width="260"
        trigger="click"
        popper-class="editor-mobile-settings-popover"
      >
        <template #reference>
          <button
            type="button"
            class="zf-icon-btn zf-icon-btn--lg mr-1"
            :class="{ 'lg:hidden': !compact }"
            aria-label="编辑器设置"
          >
            <Cog6ToothIcon class="h-5 w-5" />
          </button>
        </template>
        <div class="flex flex-col gap-3">
          <div class="zf-editor-toolbar__field zf-editor-toolbar__field--stack">
            <span class="zf-editor-toolbar__label">语言</span>
            <ZPinyinSelect
              v-model="configLanguage"
              size="small"
              :disabled="disabled"
              filterable
              placeholder="Language"
              @change="handleSelectLanguage"
            >
              <el-option v-for="l in languages" :key="l" :label="l" :value="l" />
            </ZPinyinSelect>
          </div>
          <div class="zf-editor-toolbar__field zf-editor-toolbar__field--stack">
            <span class="zf-editor-toolbar__label">编码</span>
            <ZPinyinSelect
              v-model="configEncoding"
              size="small"
              :disabled="disabled"
              filterable
              placeholder="Encoding"
              @change="handleSelectEncoding"
            >
              <el-option v-for="e in encodings" :key="e" :label="e" :value="e" />
            </ZPinyinSelect>
          </div>
          <div class="zf-editor-toolbar__field zf-editor-toolbar__field--stack">
            <span class="zf-editor-toolbar__label">主题</span>
            <el-select v-model="configTheme" size="small" :disabled="disabled" placeholder="Theme">
              <el-option v-for="t in ['default', ...themes]" :key="t" :label="t" :value="t" />
            </el-select>
          </div>
          <div class="zf-editor-toolbar__checks justify-between px-3 py-2">
            <el-checkbox
              v-model="configLineWrapping"
              :disabled="disabled"
              label="换行"
              size="small"
              class="mr-0"
            />
            <el-checkbox
              v-model="configLineNumbers"
              :disabled="disabled"
              label="行号"
              size="small"
              class="mr-0"
            />
            <el-tooltip
              :content="readonlyReason"
              :disabled="!readonly || !readonlyReason"
              popper-class="max-w-xs"
              placement="top"
            >
              <span class="inline-flex">
                <el-checkbox
                  v-model="configReadonly"
                  :disabled="disabled || readonly"
                  label="只读"
                  size="small"
                />
              </span>
            </el-tooltip>
          </div>
        </div>
      </el-popover>

      <div v-if="!compact" class="hidden lg:flex lg:items-center lg:gap-2">
        <div class="zf-editor-toolbar__field">
          <span class="zf-editor-toolbar__label">语言</span>
          <ZPinyinSelect
            v-model="configLanguage"
            size="small"
            class="lg:w-24"
            :disabled="disabled"
            filterable
            placeholder="Language"
            @change="handleSelectLanguage"
          >
            <el-option v-for="l in languages" :key="l" :label="l" :value="l" />
          </ZPinyinSelect>
        </div>

        <div class="zf-editor-toolbar__field">
          <span class="zf-editor-toolbar__label">编码</span>
          <ZPinyinSelect
            v-model="configEncoding"
            size="small"
            class="lg:w-24"
            :disabled="disabled"
            filterable
            placeholder="Encoding"
            @change="handleSelectEncoding"
          >
            <el-option v-for="e in encodings" :key="e" :label="e" :value="e" />
          </ZPinyinSelect>
        </div>

        <div class="zf-editor-toolbar__field">
          <span class="zf-editor-toolbar__label">主题</span>
          <el-select
            v-model="configTheme"
            size="small"
            class="lg:w-20"
            :disabled="disabled"
            placeholder="Theme"
          >
            <el-option v-for="t in ['default', ...themes]" :key="t" :label="t" :value="t" />
          </el-select>
        </div>

        <div class="zf-editor-toolbar__checks flex-wrap justify-center gap-x-3 gap-y-2 px-2 py-1">
          <el-checkbox
            v-model="configLineWrapping"
            :disabled="disabled"
            label="换行"
            size="small"
            class="mr-0"
          />
          <el-checkbox
            v-model="configLineNumbers"
            :disabled="disabled"
            label="行号"
            size="small"
            class="mr-0"
          />
          <el-tooltip
            :content="readonlyReason"
            :disabled="!readonly || !readonlyReason"
            popper-class="max-w-xs"
            placement="bottom"
          >
            <span class="inline-flex">
              <el-checkbox
                v-model="configReadonly"
                :disabled="disabled || readonly"
                label="只读"
                size="small"
              />
            </span>
          </el-tooltip>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElSelect, ElOption, ElCheckbox, ElPopover, ElTooltip } from 'element-plus'
import Cog6ToothIcon from '~icons/heroicons/cog-6-tooth'
import { PropType } from 'vue'
import { ToolbarConfig } from './types'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import { getFileIconName, getFileSuffix, fileSizeFormat } from '~/utils'

const props = defineProps({
  fileName: {
    type: String,
    default: 'Unknown File',
  },
  fileSize: {
    type: Number,
    required: false,
    default: null,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  config: {
    type: Object as PropType<ToolbarConfig>,
    required: true,
  },
  languages: {
    type: Array as PropType<Array<string>>,
    required: true,
  },
  encodings: {
    type: Object as PropType<Record<string, string>>,
    required: false,
    default: () => ({}),
  },
  themes: {
    type: Array as PropType<Array<string>>,
    required: true,
  },
  readonly: {
    type: Boolean,
    default: false,
  },
  compact: {
    type: Boolean,
    default: false,
  },
  readonlyReason: {
    type: String,
    default: '',
  },
})

const fileIconSvgName = computed(() => {
  return 'file-type-' + getFileIconName({ type: 'FILE', name: props.fileName })
})

const fileSuffixText = computed(() => {
  const name = props.fileName || ''
  if (!name.includes('.')) {
    return '无后缀'
  }
  return getFileSuffix(name) || '无后缀'
})

const fileSizeText = computed(() => {
  const size = props.fileSize
  if (size === undefined || size === null) {
    return '-'
  }
  if (size === 0) {
    return '0 B'
  }
  return fileSizeFormat(size)
})

const fileInfoTitle = computed(() => {
  return `后缀：${fileSuffixText.value} | 大小：${fileSizeText.value}`
})

const emits = defineEmits<{
  (_e: 'language', _data: string): void
  (_e: 'encoding', _data: string): void
  (_e: 'update:config', _data: ToolbarConfig): void
}>()

const updateConfig = <K extends keyof ToolbarConfig>(key: K, value: ToolbarConfig[K]) => {
  emits('update:config', { ...props.config, [key]: value })
}

const configLanguage = computed({
  get: () => props.config.language,
  set: (value: string) => updateConfig('language', value),
})

const configEncoding = computed({
  get: () => props.config.encoding,
  set: (value: string) => updateConfig('encoding', value),
})

const configTheme = computed({
  get: () => props.config.theme,
  set: (value: string) => updateConfig('theme', value),
})

const configLineWrapping = computed({
  get: () => props.config.lineWrapping,
  set: (value: boolean) => updateConfig('lineWrapping', value),
})

const configLineNumbers = computed({
  get: () => props.config.lineNumbers,
  set: (value: boolean) => updateConfig('lineNumbers', value),
})

const configReadonly = computed({
  get: () => props.config.readonly,
  set: (value: boolean) => updateConfig('readonly', value),
})

const handleSelectLanguage = (value: string) => {
  emits('language', value)
}

const handleSelectEncoding = (value: string) => {
  emits('encoding', value)
}
</script>

<style scoped>
.zf-editor-toolbar__field {
  @apply flex items-center rounded-zf-md border border-border-light bg-page px-2 py-1;
}

.zf-editor-toolbar__field--stack {
  @apply py-1.5;
}

.zf-editor-toolbar__label {
  @apply mr-2 shrink-0 text-xs text-secondary;
}

.zf-editor-toolbar__checks {
  @apply flex items-center rounded-zf-md border border-border bg-surface;
}
</style>
