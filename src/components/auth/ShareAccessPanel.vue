<template>
  <div class="mx-auto flex w-full max-w-md flex-1 flex-col justify-center space-y-8">
    <AuthHeading :title="title" :description="description" align="responsive" />

    <el-form class="space-y-6" @submit.prevent="emit('submit')">
      <slot />
      <el-button
        type="primary"
        size="large"
        :loading="loading"
        class="zf-btn-hero"
        @click="emit('submit')"
      >
        {{ submitText }}
      </el-button>
    </el-form>
  </div>
</template>

<script setup lang="ts">
import AuthHeading from './AuthHeading.vue'

withDefaults(
  defineProps<{
    title: string
    description?: string
    submitText: string
    loading?: boolean
  }>(),
  {
    description: '',
    loading: false,
  }
)

const emit = defineEmits<{ (e: 'submit'): void }>()
</script>
