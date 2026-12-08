<template>
  <div class="tag-input-container" :class="{ 'is-focus': isFocus }" @click="focusInput">
    <el-tag
      v-for="tag in modelValue"
      :key="tag"
      :type="resolveTagType(tag)"
      closable
      size="default"
      class="mb-2 mr-2"
      :disable-transitions="false"
      @close="handleClose(tag)"
    >
      <slot name="tag" :tag="tag" :tooltip="resolveTagTooltip(tag)">
        <el-tooltip
          v-if="resolveTagTooltip(tag)"
          :content="resolveTagTooltip(tag)"
          placement="top"
          :show-after="200"
        >
          <span>{{ tag }}</span>
        </el-tooltip>
        <span v-else>{{ tag }}</span>
      </slot>
    </el-tag>

    <input
      ref="inputRef"
      v-model="inputValue"
      class="mb-2 h-7 min-w-[80px] flex-1 bg-transparent text-sm leading-7 outline-none"
      :aria-label="inputLabel"
      :placeholder="placeholder"
      @focus="isFocus = true"
      @blur="handleInputConfirm"
      @keydown.enter.prevent="handleInputConfirm"
      @keydown.backspace="handleBackspace"
    />
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'

type ParseInput = (value: string) => string[]
type TagType = 'primary' | 'success' | 'info' | 'warning' | 'danger'
type TagTypeGetter = (tag: string) => TagType
type TagTooltipGetter = (tag: string) => string

const props = defineProps({
  modelValue: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  inputLabel: {
    type: String,
    default: '标签输入',
  },
  placeholder: {
    type: String,
    default: '+ 添加标签',
  },
  parseInput: {
    type: Function as PropType<ParseInput>,
    default: undefined,
  },
  tagType: {
    type: Function as PropType<TagTypeGetter>,
    default: undefined,
  },
  tagTooltip: {
    type: Function as PropType<TagTooltipGetter>,
    default: undefined,
  },
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void
  (e: 'change'): void
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const inputValue = ref('')
const isFocus = ref(false)

const defaultParseInput = (value: string) => {
  return value
    .split(/[\n,，]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

const focusInput = () => {
  inputRef.value?.focus()
}

const resolveTagType = (tag: string) => {
  return props.tagType?.(tag) || 'info'
}

const resolveTagTooltip = (tag: string) => {
  return props.tagTooltip?.(tag) || ''
}

const updateTags = (nextTags: string[]) => {
  emit('update:modelValue', nextTags)
  emit('change')
}

const handleInputConfirm = () => {
  isFocus.value = false
  const rawValue = inputValue.value.trim()
  if (rawValue) {
    const parseInput = props.parseInput || defaultParseInput
    const nextTags = parseInput(rawValue)
    const current = new Set(props.modelValue)
    let hasChange = false

    nextTags.forEach((tag) => {
      if (!current.has(tag)) {
        current.add(tag)
        hasChange = true
      }
    })

    if (hasChange) {
      updateTags(Array.from(current))
    }
  }

  inputValue.value = ''
}

const handleBackspace = () => {
  if (!inputValue.value && props.modelValue.length > 0) {
    const nextTags = [...props.modelValue]
    nextTags.pop()
    updateTags(nextTags)
  }
}

const handleClose = (tag: string) => {
  updateTags(props.modelValue.filter((item) => item !== tag))
}

defineExpose({
  focusInput,
})
</script>

<style scoped>
.tag-input-container {
  @apply box-border flex min-h-[46px] w-full cursor-text flex-wrap items-center rounded-zf-md border bg-surface p-2;
  border-color: var(--el-border-color-light);
  transition:
    border-color 0.2s,
    box-shadow 0.2s;
}

.tag-input-container:hover {
  border-color: var(--el-border-color);
}

.tag-input-container.is-focus {
  border-color: var(--zfile-primary);
  box-shadow: 0 0 0 1px var(--zfile-primary);
}

:deep(.el-tag) {
  border-radius: var(--zf-radius-sm);
}
</style>
