<template>
  <div
    class="zf-admin-setting-field"
    data-setting-item
    :class="{
      'zf-admin-setting-field--span': span,
      'zf-admin-setting-field--error': !!error,
      'zf-admin-setting-field--inline': inline,
    }"
  >
    <div v-if="label || $slots.label || $slots.action" class="zf-admin-setting-field__head">
      <span v-if="modified" class="zf-admin-setting-field__dot" aria-hidden="true"></span>
      <component
        :is="labelFor ? 'label' : 'span'"
        :id="titleId"
        :for="labelFor || undefined"
        class="zf-admin-setting-field__label"
        data-setting-item-title
      >
        <span v-if="required" class="mr-1 text-danger" aria-hidden="true">*</span>
        <slot name="label">{{ label }}</slot>
        <ProBadge v-if="pro" :tier="proTier" />
      </component>
      <span v-if="modified" class="sr-only">已修改</span>
      <button
        v-if="modified"
        :id="revertId"
        type="button"
        class="zf-btn-action zf-admin-setting-field__revert"
        :aria-labelledby="`${revertId} ${titleId}`"
        @click="emit('revert')"
      >
        <ArrowUturnLeftIcon class="h-3 w-3" aria-hidden="true" />
        撤销
      </button>
      <div v-if="$slots.action" class="zf-admin-setting-field__action">
        <slot name="action"></slot>
      </div>
    </div>
    <div v-if="inline" class="zf-admin-setting-field__control">
      <slot></slot>
    </div>
    <slot v-else></slot>
    <p v-if="error" :id="errorId" class="zf-admin-setting-field__error" role="alert">
      {{ error }}
    </p>
    <div v-if="hint || $slots.hint" class="zf-admin-setting-field__hint">
      <slot name="hint">{{ hint }}</slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import ArrowUturnLeftIcon from '~icons/heroicons/arrow-uturn-left'
import ProBadge from './ProBadge.vue'
import useFieldErrorLink from '~/composables/admin/useFieldErrorLink'

const props = withDefaults(
  defineProps<{
    label?: string
    hint?: string
    labelFor?: string
    required?: boolean
    pro?: boolean
    proTier?: 'pro' | 'max'
    span?: boolean
    inline?: boolean
    modified?: boolean
    error?: string
  }>(),
  {
    label: '',
    hint: '',
    labelFor: '',
    required: false,
    pro: false,
    proTier: 'pro',
    span: false,
    inline: false,
    modified: false,
    error: '',
  }
)

const emit = defineEmits<{ revert: [] }>()

const titleId = useId()
const revertId = useId()
const errorId = useFieldErrorLink(
  () => props.labelFor,
  () => props.error
)
</script>

<style scoped>
.zf-admin-setting-field {
  @apply flex min-w-0 flex-col gap-1.5;
}

.zf-admin-setting-field--span {
  grid-column: 1 / -1;
}

.zf-admin-setting-field--inline {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 11rem);
  column-gap: 1rem;
  row-gap: 0.25rem;
}

.zf-admin-setting-field--inline > .zf-admin-setting-field__head {
  grid-area: 1 / 1;
  align-self: end;
}

.zf-admin-setting-field--inline > .zf-admin-setting-field__hint {
  grid-area: 2 / 1;
  align-self: start;
}

.zf-admin-setting-field__control {
  grid-area: 1 / 2 / 3 / 3;
  @apply flex min-w-0 items-center justify-end self-center;
}

.zf-admin-setting-field__control > :deep(.el-select),
.zf-admin-setting-field__control > :deep(.el-input-number) {
  width: 100%;
}

.zf-admin-setting-field--inline > .zf-admin-setting-field__error {
  grid-area: 3 / 2;
}

.zf-admin-setting-field__head {
  @apply flex min-h-5 items-center gap-2;
}

.zf-admin-setting-field__label {
  @apply flex min-w-0 items-center text-sm font-medium leading-5 text-primary;
}

.zf-admin-setting-field__action {
  @apply ml-auto flex shrink-0 items-center gap-3;
}

.zf-admin-setting-field__hint {
  @apply text-xs leading-[1.125rem] text-secondary;
}

.zf-admin-setting-field__dot {
  @apply h-1.5 w-1.5 shrink-0 rounded-full bg-zp;
}

.zf-admin-setting-field__revert {
  @apply -ml-1 inline-flex items-center gap-1 rounded-full px-1.5 text-xs leading-5 text-secondary transition-colors hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

.zf-admin-setting-field__error {
  @apply text-xs leading-[1.125rem] text-danger;
}

.zf-admin-setting-field--error .zf-admin-setting-field__label {
  @apply text-danger;
}

.zf-admin-setting-field--error:not(:has(.zf-admin-setting-row__field--invalid)) :deep(.el-input),
.zf-admin-setting-field :deep(.zf-admin-setting-row__field--invalid .el-input) {
  --el-input-border-color: var(--el-color-danger);
  --el-input-hover-border-color: var(--el-color-danger);
  --el-input-focus-border-color: var(--el-color-danger);
}

.zf-admin-setting-field :deep(.el-form-item) {
  @apply mb-0;
}
</style>
