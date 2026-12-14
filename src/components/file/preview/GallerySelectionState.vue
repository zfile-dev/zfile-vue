<template>
  <slot :selected="selected" />
</template>

<script setup lang="ts">
import { isSelected } from '~/composables/file/useFileSelect'
import type { FileListItem } from '~/stores/file-data'

// 选择变化只更新当前图片的控件，保留已加载的图片和布局。
const props = defineProps<{ item: FileListItem }>()
const selected = computed(() => isSelected(props.item))
</script>
