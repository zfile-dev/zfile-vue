<template>
  <ZDialogHeader
    class="zf-file-action-header"
    :class="{
      'zf-file-action-header--success': success,
      'zf-file-action-header--solid-success': success && solidSuccessIcon,
    }"
    :title="title"
    :icon="success ? CheckIcon : undefined"
    tone="success"
  >
    <template #title>
      <span class="zf-file-action-header__title">{{ title }}</span>
    </template>
    <template v-if="success" #subtitle>
      <div class="zf-file-action-header__subtitle">
        <span v-if="subtitle">{{ subtitle }}</span>
        <button type="button" @click="emit('copy')">
          <i-mdi-content-copy class="h-4 w-4" aria-hidden="true" />
          复制全部信息
        </button>
      </div>
    </template>
  </ZDialogHeader>
</template>

<script setup lang="ts">
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import CheckIcon from '~icons/lucide/check'

defineProps<{
  title: string
  success: boolean
  subtitle?: string
  solidSuccessIcon?: boolean
}>()

const emit = defineEmits<{ copy: [] }>()
</script>

<style scoped lang="scss">
.zf-file-action-header {
  @apply w-full;

  &--solid-success :deep(.zf-icon-tile) {
    @apply rounded-full border-0;
    background: var(--el-color-success);
    color: var(--el-color-white);

    svg {
      @apply size-8;
    }
  }

  &__subtitle {
    @apply flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal leading-5 text-secondary;

    button {
      @apply inline-flex items-center gap-1.5 rounded-zf-sm border-0 bg-zp/10 px-2 text-xs font-medium leading-5 text-zp no-underline transition-colors hover:bg-zp/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp;
    }
  }
}
</style>
