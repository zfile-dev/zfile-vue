<template>
  <el-form
    ref="formRef"
    inline
    class="zf-table-search-form"
    :class="formClass"
    :size="size"
    :label-width="labelWidth"
    :label-position="labelPosition"
    :model="modelValue"
  >
    <el-row class="zf-table-search-form__row" :class="rowClass" :gutter="20">
      <slot></slot>
      <el-col :xs="24" :sm="12" :lg="columnSpan">
        <el-button
          type="primary"
          :icon="MagnifyingGlassIcon"
          :loading="loading"
          @click="handleSearch"
        >
          查询
        </el-button>
        <el-button :icon="ArrowPathIcon" :loading="loading" @click="handleReset"> 重置 </el-button>
      </el-col>
    </el-row>
  </el-form>
</template>

<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'
import ArrowPathIcon from '~icons/heroicons/arrow-path'

type ElementSize = '' | 'default' | 'small' | 'large'
type LabelPosition = 'left' | 'right' | 'top'

withDefaults(
  defineProps<{
    modelValue: Record<string, unknown>
    loading?: boolean
    labelWidth?: string | number
    labelPosition?: LabelPosition
    size?: ElementSize
    columnSpan?: number
    formClass?: string
    rowClass?: string
  }>(),
  {
    loading: false,
    labelWidth: 80,
    labelPosition: 'right',
    size: 'small',
    columnSpan: 8,
    formClass: '',
    rowClass: '',
  }
)

const emit = defineEmits<{
  (_e: 'search'): void
  (_e: 'reset'): void
}>()

const formRef = ref<FormInstance>()

const handleSearch = () => emit('search')
const handleReset = () => {
  formRef.value?.resetFields()
  emit('reset')
}

defineExpose({
  formRef,
  resetFields: () => formRef.value?.resetFields(),
})
</script>

<style scoped>
.zf-table-search-form__row {
  @apply w-full;
}

.zf-table-search-form :deep(.el-form-item) {
  --el-form-item-margin-bottom: 0;
  @apply w-full;
}

.zf-table-search-form :deep(.el-input),
.zf-table-search-form :deep(.el-select),
.zf-table-search-form :deep(.el-date-editor) {
  @apply w-full;
}
</style>
