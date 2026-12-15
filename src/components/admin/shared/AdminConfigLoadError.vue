<template>
  <ZEmptyState
    illustration="error"
    :label="refresh ? '配置已保存，但重新加载失败' : title + '加载失败'"
  >
    <el-button class="mt-3" type="primary" @click="$emit('retry')">重新加载</el-button>
  </ZEmptyState>
</template>

<script setup lang="ts">
import ZEmptyState from '~/components/ZEmptyState.vue'

defineProps<{ title: string; refresh?: boolean }>()
defineEmits<{ retry: [] }>()
</script>
