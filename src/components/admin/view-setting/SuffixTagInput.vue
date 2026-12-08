<template>
  <TagInput
    :model-value="modelValue"
    :input-label="inputLabel"
    placeholder="+ 添加后缀"
    :parse-input="parseSuffixInput"
    :tag-type="getConflictType"
    :tag-tooltip="getConflictMessage"
    @update:model-value="emit('update:modelValue', $event)"
    @change="emit('change')"
  >
    <template #tag="{ tag, tooltip }">
      <el-tooltip v-if="tooltip" :content="tooltip" placement="top" :show-after="200">
        <span class="flex items-center">
          {{ tag }}
          <i-mdi-alert-circle-outline class="ml-1 text-xs text-warning" />
        </span>
      </el-tooltip>
      <span v-else>{{ tag }}</span>
    </template>
  </TagInput>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import TagInput from '~/components/admin/shared/TagInput.vue'
import type { ConflictResult } from '~/composables/admin/usePreviewerConfig'

const props = defineProps({
  modelValue: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  checkConflict: {
    type: Function as PropType<(suffix: string) => ConflictResult | null>,
    default: () => null,
  },
  inputLabel: {
    type: String,
    default: '后缀输入',
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const getConflict = (suffix: string) => {
  return props.checkConflict(suffix)
}

const getConflictType = (suffix: string) => {
  const conflict = getConflict(suffix)
  if (conflict?.status === 'shadowed') return 'warning'
  return 'info'
}

const getConflictMessage = (suffix: string) => {
  const conflict = getConflict(suffix)
  if (conflict?.status === 'shadowed') {
    const names = conflict.others.join(', ')
    return `被优先级更高的「${names}」覆盖，不作为默认打开方式，可通过打开方式菜单选择`
  }
  return ''
}
const parseSuffixInput = (value: string) => {
  return value
    .trim()
    .toLowerCase()
    .split(/[,，\s]+/)
    .filter(Boolean)
}
</script>
