<template>
  <div
    class="grid gap-2"
    :class="{ 'sm:grid-cols-2': columns === 2 }"
    role="radiogroup"
    :aria-label="label"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="modelValue === option.value"
      class="flex w-full items-start gap-3 rounded-zf-md border bg-surface p-3 text-left transition-colors hover:border-border-dark"
      :class="modelValue === option.value ? 'border-zp bg-zp/5' : 'border-border'"
      :data-testid="testIdPrefix ? `${testIdPrefix}-${option.value}` : undefined"
      @click="emit('update:modelValue', option.value)"
    >
      <span
        class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
        :class="modelValue === option.value ? 'border-zp bg-zp' : 'border-border-dark'"
      >
        <span v-if="modelValue === option.value" class="h-1.5 w-1.5 rounded-full bg-white" />
      </span>
      <span class="min-w-0">
        <span class="flex items-center gap-2 text-sm font-medium text-regular">
          {{ option.label }}
          <ZStatusBadge v-if="option.recommended" type="primary" size="sm">推荐</ZStatusBadge>
        </span>
        <span class="mt-1 block text-xs leading-5 text-secondary">{{ option.description }}</span>
      </span>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import type { SsoChoiceOption } from '../ssoMeta'

withDefaults(
  defineProps<{
    modelValue: T
    options: SsoChoiceOption<T>[]
    label: string
    columns?: 1 | 2
    testIdPrefix?: string
  }>(),
  { columns: 1, testIdPrefix: undefined }
)

const emit = defineEmits<{
  'update:modelValue': [_value: T]
}>()
</script>
