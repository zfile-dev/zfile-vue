<template>
  <el-checkbox
    ref="checkbox"
    :aria-label="'选择 ' + (row.displayName || row.name)"
    :size="size"
    :disabled="disabled"
    :model-value="selected"
    @click.stop
    @change="emit('toggle')"
  />
</template>

<script setup lang="ts">
import type { FileListItem } from '~/stores/file-data'
import { isSelected } from '~/composables/file/useFileSelect'

const props = defineProps<{
  row: FileListItem
  disabled: boolean
  size?: 'large' | 'default' | 'small'
}>()
const emit = defineEmits<{ toggle: [] }>()
const selected = computed(() => isSelected(props.row))
const checkbox = ref<{ $el: HTMLElement } | null>(null)

// 在单元格内订阅选择变化，避免 Element Plus 因一行变化重新渲染整个表体。
watchPostEffect(() => {
  checkbox.value?.$el.closest('tr')?.classList.toggle('select-row', selected.value)
})
</script>
