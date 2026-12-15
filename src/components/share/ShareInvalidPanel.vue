<template>
  <ShareHeroShell :title="error.title" :description="error.description">
    <div class="mt-4 flex flex-col items-center gap-6">
      <code
        class="max-w-full select-all break-all rounded-zf-md bg-zf-tile px-3 py-1.5 text-center text-sm text-regular"
        >{{ shareKey }}</code
      >
      <el-button type="primary" size="large" @click="$emit('action')">
        输入其他分享码
        <i-lucide-arrow-right class="ml-2 h-4 w-4" aria-hidden="true" />
      </el-button>
    </div>
  </ShareHeroShell>
</template>

<script setup lang="ts">
import type { ShareAccessError } from '~/composables/share/shareAccessError'
import ShareHeroShell from './ShareHeroShell.vue'

defineProps<{ error: ShareAccessError; shareKey: string }>()
defineEmits<{ (e: 'action'): void }>()
</script>
