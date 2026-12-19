<script setup lang="ts">
import AdminNoticeBanner from '~/components/admin/shared/AdminNoticeBanner.vue'

defineProps<{ message: string; hasData: boolean; retrying?: boolean }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <AdminNoticeBanner
    :title="hasData ? '刷新失败，当前显示上次加载的结果' : '列表加载失败'"
    role="alert"
  >
    {{ message }}
    <template #actions>
      <el-button size="small" :loading="retrying" @click="$emit('retry')">重试</el-button>
    </template>
  </AdminNoticeBanner>
</template>
