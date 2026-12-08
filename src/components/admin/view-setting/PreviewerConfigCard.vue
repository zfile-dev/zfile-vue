<template>
  <div class="bg-surface px-5 py-3.5 max-sm:px-4">
    <div class="flex items-center gap-3">
      <div
        class="zf-drag-handle -ml-1 shrink-0 cursor-move touch-none select-none rounded-zf-sm p-1 text-placeholder transition-colors hover:bg-zf-hover hover:text-regular"
        title="拖拽调整优先级"
        role="button"
        aria-label="拖拽调整优先级"
        data-previewer-drag-handle
      >
        <i-mdi-drag class="h-5 w-5" />
      </div>
      <span class="w-4 shrink-0 text-right text-xs tabular-nums text-secondary">
        {{ index + 1 }}
      </span>
      <FileTypeIcon :name="iconName" class="h-6 w-6 shrink-0" aria-hidden="true" />

      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span class="text-sm font-medium text-primary">{{ previewer.name }}</span>
          <el-tooltip v-if="tip" :content="tip" placement="top" :max-width="360">
            <i-mdi-information-outline
              class="cursor-help text-base text-placeholder transition-colors hover:text-zp"
            />
          </el-tooltip>
          <el-tooltip
            v-if="shadowedCount > 0"
            content="这些后缀已由排在前面的预览器默认打开，这里只作为备选，可在文件的「打开方式」菜单中选择。"
            placement="top"
            :max-width="320"
          >
            <span
              class="zf-tone--warning cursor-help rounded-full border px-2 text-xs leading-5"
              data-testid="admin-previewer-shadowed"
            >
              {{ shadowedCount }} 个重复
            </span>
          </el-tooltip>
        </div>
        <p
          v-if="!isExpanded"
          class="mt-0.5 font-mono text-xs leading-5"
          :class="[
            modelValue.length ? 'text-secondary' : 'text-warning',
            previewer.editable ? 'truncate' : 'break-words',
          ]"
        >
          <template v-if="modelValue.length">
            {{ summary }}<span v-if="!previewer.editable" class="font-sans"> · 固定，不可修改</span>
          </template>
          <span v-else class="font-sans">未配置后缀，不会接管任何文件</span>
        </p>
      </div>

      <div v-if="previewer.editable" class="flex shrink-0 items-center gap-1">
        <template v-if="isExpanded">
          <el-button link @click="emit('reset')">恢复默认</el-button>
          <el-button v-if="modelValue.length > 0" link type="danger" @click="handleClear">
            清空
          </el-button>
          <span class="mx-1 h-3.5 w-px bg-border" aria-hidden="true"></span>
        </template>
        <el-button
          link
          type="primary"
          :aria-expanded="isExpanded"
          :aria-label="`${isExpanded ? '完成编辑' : '编辑'}${previewer.name}后缀`"
          @click="isExpanded = !isExpanded"
        >
          {{ isExpanded ? '完成' : '编辑' }}
        </el-button>
      </div>
    </div>

    <div v-if="isExpanded" class="mt-3 pl-[4.25rem] max-sm:pl-0">
      <SuffixTagInput
        :model-value="modelValue"
        :input-label="previewer.name + '后缀配置'"
        :check-conflict="checkConflict"
        @update:model-value="updateModelValue"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import { PREVIEWER_ICON } from '~/components/admin/view-setting/previewer-icon'
import SuffixTagInput from '~/components/admin/view-setting/SuffixTagInput.vue'
import type { ConflictResult, PreviewerOrderItem } from '~/composables/admin/usePreviewerConfig'
import MessageBox from '~/components/messageBox/messageBox'

const props = defineProps({
  previewer: {
    type: Object as PropType<PreviewerOrderItem>,
    required: true,
  },
  index: {
    type: Number,
    required: true,
  },
  modelValue: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  tip: {
    type: String,
    default: '',
  },
  checkConflict: {
    type: Function as PropType<(suffix: string) => ConflictResult | null>,
    default: () => null,
  },
})

const emit = defineEmits(['update:modelValue', 'reset'])

const isExpanded = ref(false)

const SUMMARY_LIMIT = 8

const iconName = computed(() => PREVIEWER_ICON[props.previewer.key] ?? 'file-type-file')

const updateModelValue = (val: string[]) => {
  emit('update:modelValue', val)
}

const handleClear = () => {
  const count = props.modelValue.length
  if (count <= 5) {
    emit('update:modelValue', [])
    return
  }
  MessageBox.confirm(`确认清空「${props.previewer.name}」的 ${count} 个后缀？`, '清空后缀', {
    confirmButtonText: '清空',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      emit('update:modelValue', [])
    })
    .catch(() => {})
}

const shadowedCount = computed(
  () =>
    props.modelValue.filter((suffix) => props.checkConflict(suffix)?.status === 'shadowed').length
)

const summary = computed(() => {
  const shown = props.modelValue.slice(0, SUMMARY_LIMIT).join(' ')
  return props.modelValue.length > SUMMARY_LIMIT
    ? `${shown} … 共 ${props.modelValue.length} 个`
    : shown
})
</script>
