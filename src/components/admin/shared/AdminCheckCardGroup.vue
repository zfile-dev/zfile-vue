<template>
  <div class="grid gap-2.5" role="group" :aria-label="label">
    <div v-for="option in options" :key="option.value" class="group relative min-w-0">
      <input
        :id="`${groupId}-${option.value}-input`"
        type="checkbox"
        class="peer sr-only"
        :checked="isChecked(option)"
        :disabled="option.disabled"
        :aria-label="option.title"
        :aria-describedby="hasDescription(option) ? `${groupId}-${option.value}` : undefined"
        :data-testid="testIdPrefix ? `${testIdPrefix}-${option.value}` : undefined"
        @change="toggle(option)"
      />
      <span
        class="flex h-full min-w-0 gap-3 rounded-zf-lg border transition-colors duration-200 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-zp"
        :class="[
          compact ? 'items-center px-3 py-2.5' : 'items-start p-3.5',
          isChecked(option)
            ? 'border-zp bg-zp/5 ring-1 ring-zp/30 dark:border-zp/60 dark:bg-zp/10 dark:ring-zp/15'
            : [
                'border-border bg-surface',
                option.disabled ? 'opacity-60' : 'group-hover:border-zp/50',
              ],
        ]"
      >
        <label
          :for="`${groupId}-${option.value}-input`"
          class="zf-admin-check-card__hit"
          :class="option.disabled ? 'cursor-not-allowed' : 'cursor-pointer'"
          aria-hidden="true"
        ></label>
        <span
          v-if="option.icon"
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-md"
          :class="isChecked(option) ? 'bg-surface text-zp' : 'bg-zf-tile text-regular'"
        >
          <component :is="option.icon" class="h-4 w-4" aria-hidden="true" />
        </span>
        <span class="min-w-0 flex-1">
          <span
            class="block text-sm font-medium"
            :class="isChecked(option) ? 'text-zp' : 'text-primary'"
          >
            {{ option.title }}
          </span>
          <span
            v-if="hasDescription(option)"
            :id="`${groupId}-${option.value}`"
            class="zf-admin-check-card__description block text-xs leading-5 text-secondary"
          >
            <slot name="description" :option="option">{{ option.description }}</slot>
          </span>
        </span>
        <span
          class="flex h-5 w-5 shrink-0 items-center justify-center rounded-zf-sm border"
          :class="
            isChecked(option) ? 'border-zp bg-zp text-on-zp' : 'border-border-dark bg-surface'
          "
          aria-hidden="true"
        >
          <CheckIcon v-if="isChecked(option)" class="h-3.5 w-3.5" />
        </span>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
import { useId } from 'vue'
import CheckIcon from '~icons/heroicons/check'
import type { AdminCheckCardOption } from '~/types/admin/check-card'

const model = defineModel<T[]>({ required: true })

const {
  options,
  label,
  testIdPrefix = undefined,
  compact = false,
} = defineProps<{
  options: readonly AdminCheckCardOption<T>[]
  label: string
  testIdPrefix?: string
  compact?: boolean
}>()

const slots = defineSlots<{
  description?: (_props: { option: AdminCheckCardOption<T> }) => any
}>()

const groupId = useId()

const hasDescription = (option: AdminCheckCardOption<T>) =>
  !!option.description || !!slots.description

const isChecked = (option: AdminCheckCardOption<T>) => model.value.includes(option.value)

const toggle = (option: AdminCheckCardOption<T>) => {
  if (option.disabled) return
  model.value = isChecked(option)
    ? model.value.filter((value) => value !== option.value)
    : [...model.value, option.value]
}
</script>

<style scoped>
.zf-admin-check-card__hit {
  @apply absolute inset-0 z-[1] rounded-zf-lg;
}

.zf-admin-check-card__description :deep(a) {
  @apply relative z-[2];
}
</style>
