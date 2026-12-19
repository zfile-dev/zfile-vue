<template>
  <el-tooltip :content="copied ? '已复制' : '复制'" placement="top" :show-after="200">
    <button
      v-bind="$attrs"
      type="button"
      class="zf-btn-action zf-copy-button"
      :class="[
        `zf-copy-button--${size}`,
        { 'zf-copy-button--bordered': bordered, 'is-copied': copied },
      ]"
      :aria-label="`复制${label}`"
      :disabled="!text"
      @click="copy"
    >
      <CheckIcon v-if="copied" class="zf-copy-button__icon" aria-hidden="true" />
      <DocumentDuplicateIcon v-else class="zf-copy-button__icon" aria-hidden="true" />
    </button>
  </el-tooltip>
  <span class="sr-only" aria-live="polite">{{ copied ? `${label}已复制` : '' }}</span>
</template>

<script setup lang="ts">
import { copyToClipboard } from '~/utils'
import CheckIcon from '~icons/heroicons/check'
import DocumentDuplicateIcon from '~icons/heroicons/document-duplicate'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    text: string
    label: string
    signal?: AbortSignal
    bordered?: boolean
    size?: 'sm' | 'md'
  }>(),
  {
    signal: undefined,
    bordered: false,
    size: 'sm',
  }
)

const copied = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | undefined

const copy = async () => {
  if (!(await copyToClipboard(props.text, false, props.signal))) return
  copied.value = true
  clearTimeout(resetTimer)
  resetTimer = setTimeout(() => {
    copied.value = false
  }, 1500)
}

onBeforeUnmount(() => clearTimeout(resetTimer))

defineExpose({ copy })
</script>

<style scoped>
.zf-copy-button {
  @apply inline-flex shrink-0 cursor-pointer items-center justify-center rounded-zf-sm border-0 bg-transparent p-0 text-secondary transition-colors hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zp disabled:cursor-not-allowed disabled:opacity-50;
}

.zf-copy-button--sm {
  @apply h-5 w-5;
}

.zf-copy-button--md {
  @apply h-7 w-7 rounded-zf-md;
}

.zf-copy-button__icon {
  @apply h-3.5 w-3.5;
}

.zf-copy-button--md .zf-copy-button__icon {
  @apply h-4 w-4;
}

.zf-copy-button--bordered {
  @apply h-6 w-6 border border-solid border-border bg-surface;
}

.zf-copy-button.is-copied {
  @apply text-success hover:text-success;
}
</style>
