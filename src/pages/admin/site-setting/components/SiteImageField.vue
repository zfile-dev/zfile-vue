<template>
  <AdminSettingField
    :label="label"
    :label-for="inputId"
    class="zf-site-image-field zf-site-preview-field"
    :error="error"
  >
    <template v-if="hideHint" #label>
      <span class="inline-flex items-center gap-1">
        <span>{{ label }}</span>
        <el-tooltip placement="top" content="支持图片地址、Base64 或上传">
          <button
            type="button"
            class="inline-flex items-center text-placeholder transition-colors hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            :aria-label="`查看${label}格式说明`"
          >
            <QuestionMarkCircleIcon class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </el-tooltip>
      </span>
    </template>
    <div class="zf-site-image-field__control grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-1.5">
      <el-input
        :id="inputId"
        :model-value="showEmbedded ? '内嵌' : model"
        :placeholder="placeholder"
        :readonly="showEmbedded"
        :clearable="!showEmbedded"
        :title="showEmbedded ? embeddedDescription : undefined"
        :aria-describedby="hideHint ? undefined : hintId"
        class="min-w-0"
        @update:model-value="model = $event"
        @focus="editing = !showEmbedded"
        @blur="editing = false"
      >
        <template v-if="showEmbedded" #prefix>
          <img
            :src="model || undefined"
            alt=""
            class="size-4 shrink-0 rounded-zf-sm object-contain"
          />
        </template>
        <template v-if="showEmbedded" #suffix>
          <button
            type="button"
            class="flex size-4 items-center justify-center rounded-zf-sm text-secondary hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            :aria-label="`清除${label}`"
            :title="`清除${label}`"
            @click="clearImage"
          >
            <i-heroicons-x-mark class="size-3" aria-hidden="true" />
          </button>
        </template>
      </el-input>
      <el-button
        native-type="button"
        class="!w-8 !px-0"
        :data-testid="uploadTestId"
        :aria-label="`${embedded ? '更换' : '上传'}${label}`"
        :title="embedded ? '更换图片' : '上传图片'"
        @click="fileInput?.click()"
      >
        <i-heroicons-arrow-up-tray class="size-4" aria-hidden="true" />
      </el-button>
      <input ref="fileInput" type="file" :accept="accept" hidden @change="handleChange" />
    </div>
    <template v-if="!hideHint" #hint>
      <span :id="hintId">支持图片地址、Base64 或上传</span>
    </template>
  </AdminSettingField>
</template>

<script setup lang="ts">
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import QuestionMarkCircleIcon from '~icons/heroicons/question-mark-circle'
import { fileToBase64 } from '~/utils'

const props = withDefaults(
  defineProps<{
    label: string
    inputId: string
    error?: string
    accept?: string
    uploadTestId: string
    hideHint?: boolean
    placeholder?: string
  }>(),
  {
    error: '',
    accept: 'image/*',
    hideHint: false,
    placeholder: '图片地址或 Base64',
  }
)

const model = defineModel<string | null>({ required: true })
const toast = useToast()
const fileInput = useTemplateRef('fileInput')

const hintId = useId()
const editing = ref(false)
const embedded = computed(() => /^data:image\/[^,]+,[\s\S]+/i.test(model.value?.trim() || ''))
const showEmbedded = computed(() => embedded.value && !editing.value)
const embeddedDescription = computed(() => {
  const value = model.value || ''
  const separator = value.indexOf(',')
  if (!value.slice(0, separator).toLowerCase().endsWith(';base64')) return '内嵌图片'
  const data = value.slice(separator + 1).trim()
  const padding = data.endsWith('==') ? 2 : Number(data.endsWith('='))
  const bytes = Math.floor((data.length * 3) / 4) - padding
  const size = bytes < 1024 ? `${bytes} B` : `${Math.round(bytes / 1024)} KB`
  return `Base64 图片 · ${size}`
})

let selection = 0

const clearImage = () => {
  selection++
  model.value = ''
  editing.value = true
  document.getElementById(props.inputId)?.focus()
}

const handleChange = async () => {
  const input = fileInput.value
  const file = input?.files?.[0]
  if (!input || !file) return
  input.value = ''
  const request = ++selection
  if (file.size > 1024 * 1024) {
    toast.error(`${props.label}上限为 1 MB`)
    return
  }

  const original = model.value
  try {
    const base64 = await fileToBase64(file)
    if (request !== selection || model.value !== original) return
    editing.value = false
    model.value = base64 as string
    toast.success(`已选择${props.label}，保存后生效`)
  } catch (err) {
    if (request !== selection) return
    toast.error('图片转换失败，请重试')
    console.error(`[AdminSiteSetting] ${props.label}转换失败:`, err)
  }
}
</script>

<style scoped>
.zf-site-image-field :deep(.zf-admin-setting-field__hint) {
  grid-column: 1 / -1;
}

.zf-site-image-field__control :deep(.el-input__wrapper) {
  @apply min-w-0 px-2;
}

.zf-site-image-field__control :deep(.el-input__inner) {
  @apply min-w-0 text-ellipsis;
}

.zf-site-image-field__control :deep(.el-input__inner[readonly]) {
  @apply text-xs;
}

.zf-site-image-field__control :deep(.el-input__prefix-inner > :last-child),
.zf-site-image-field__control :deep(.el-input__suffix-inner > :first-child) {
  margin-inline: 0.25rem;
}
</style>
