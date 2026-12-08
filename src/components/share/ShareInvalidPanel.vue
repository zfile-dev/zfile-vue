<template>
  <div
    class="mx-auto flex w-full max-w-md flex-1 flex-col justify-center space-y-6 text-center md:text-left"
  >
    <AuthHeading :title="error.title" :description="error.description" align="responsive" />
    <div class="break-all rounded-zf-md bg-zf-tile px-3 py-2 font-mono text-sm text-regular">
      {{ shareKey }}
    </div>
    <div class="pt-2">
      <el-button type="primary" size="large" class="w-full px-8 md:w-auto" @click="$emit('action')">
        {{ error.editCode ? '修改分享码' : '输入其他分享码' }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import AuthHeading from '~/components/auth/AuthHeading.vue'

import type { ShareAccessError } from '~/composables/share/shareAccessError'

defineProps<{ error: ShareAccessError; shareKey: string }>()
defineEmits<{ (e: 'action'): void }>()
</script>
