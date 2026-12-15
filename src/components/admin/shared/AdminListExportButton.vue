<template>
  <el-button :icon="DocumentArrowDownIcon" :disabled="disabled" @click="handleExport">
    <slot />
  </el-button>
</template>

<script setup lang="ts">
import DocumentArrowDownIcon from '~icons/heroicons/document-arrow-down'

const props = defineProps<{ keywordPending: boolean; disabled: boolean }>()
const emit = defineEmits<{ export: [] }>()
const toast = useToast()

const handleExport = () => {
  if (props.keywordPending) {
    toast.warning('搜索条件尚未生效，请先搜索再导出。')
    return
  }
  emit('export')
}
</script>
