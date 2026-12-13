<template>
  <div class="zf-admin-radio-card-group grid" role="radiogroup" :aria-label="label">
    <div v-for="option in options" :key="option.value" class="group relative min-w-0">
      <input
        :id="`${groupName}-${option.value}`"
        type="radio"
        class="peer sr-only"
        :name="groupName"
        :value="option.value"
        :checked="modelValue === option.value"
        :disabled="option.disabled"
        :aria-label="option.title"
        :aria-describedby="`${groupName}-${option.value}-description`"
        :data-testid="testIdPrefix ? `${testIdPrefix}-${option.value}` : undefined"
        @change="selectOption(option)"
      />
      <span
        class="zf-admin-radio-card-group__card relative flex h-full min-w-0 flex-col border transition-colors duration-200 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-zp peer-disabled:opacity-50"
        :class="[
          cardClass,
          modelValue === option.value
            ? (selectedClass?.(option) ??
              'border-zp bg-zp/5 ring-1 ring-zp/30 dark:border-zp/60 dark:bg-zp/10 dark:ring-zp/15')
            : ['border-border bg-surface', { 'group-hover:border-zp/50': !option.disabled }],
        ]"
      >
        <label
          :for="`${groupName}-${option.value}`"
          class="zf-admin-radio-card-group__hit"
          :class="option.disabled ? 'cursor-not-allowed' : 'cursor-pointer'"
          aria-hidden="true"
        ></label>
        <CheckIcon
          v-if="compact && modelValue === option.value"
          class="absolute right-1 top-1 z-[3] h-3.5 w-3.5 text-zp"
          aria-hidden="true"
        />
        <span v-if="!compact" class="flex items-center justify-between gap-2">
          <span class="flex min-w-0 items-center gap-2">
            <slot name="title" :option="option" :selected="modelValue === option.value">
              <span
                class="text-sm font-semibold"
                :class="modelValue === option.value ? 'text-zp' : 'text-primary'"
              >
                {{ option.title }}
              </span>
            </slot>
            <slot name="badge" :option="option" :selected="modelValue === option.value" />
          </span>
          <slot name="indicator" :option="option" :selected="modelValue === option.value">
            <span
              class="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
              :class="
                modelValue === option.value
                  ? 'border-zp bg-zp text-on-zp'
                  : 'border-border-dark bg-surface'
              "
              :data-testid="testIdPrefix ? `${testIdPrefix}-${option.value}-indicator` : undefined"
              aria-hidden="true"
            >
              <CheckIcon v-if="modelValue === option.value" class="h-3.5 w-3.5" />
            </span>
          </slot>
        </span>

        <span v-if="$slots.default" class="zf-admin-radio-card-group__slot">
          <slot :option="option" :selected="modelValue === option.value" />
        </span>

        <span
          v-if="compact"
          class="text-center text-sm font-medium"
          :class="modelValue === option.value ? 'text-zp' : 'text-primary'"
        >
          {{ option.title }}
        </span>
        <span
          :id="`${groupName}-${option.value}-description`"
          :class="compact ? 'sr-only' : 'text-xs leading-5 text-secondary'"
        >
          {{ option.description }}
        </span>
        <span v-if="$slots.detail" class="zf-admin-radio-card-group__slot mt-auto">
          <slot name="detail" :option="option" :selected="modelValue === option.value" />
        </span>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends AdminRadioCardOption">
import { useId } from 'vue'
import CheckIcon from '~icons/heroicons/check'
import type { AdminRadioCardOption } from '~/types/admin/radio-card'

const {
  modelValue = undefined,
  options,
  label,
  testIdPrefix = undefined,
  compact = false,
  cardClass = 'gap-3 rounded-zf-lg p-3.5',
} = defineProps<{
  modelValue?: string | number
  options: readonly T[]
  label: string
  testIdPrefix?: string
  compact?: boolean
  selectedClass?: (_option: T) => string
  cardClass?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [_value: T['value']]
}>()

defineSlots<{
  detail?: (_props: { option: T; selected: boolean }) => any
  default?: (_props: { option: T; selected: boolean }) => any
  title?: (_props: { option: T; selected: boolean }) => any
  badge?: (_props: { option: T; selected: boolean }) => any
  indicator?: (_props: { option: T; selected: boolean }) => any
}>()

const groupName = useId()

const selectOption = (option: T) => {
  if (!option.disabled && modelValue !== option.value) {
    emit('update:modelValue', option.value)
  }
}
</script>

<style scoped>
.zf-admin-radio-card-group__hit {
  @apply absolute inset-0 z-[1] rounded-[inherit];
}

.zf-admin-radio-card-group__slot {
  @apply pointer-events-none relative z-[2] flex min-w-0 flex-col gap-[inherit];
}

.zf-admin-radio-card-group__slot:empty {
  @apply hidden;
}

.zf-admin-radio-card-group__slot
  :deep(:is(a, button, input, textarea, select, .el-input, .el-input-number, .el-select)) {
  @apply pointer-events-auto;
}
</style>
