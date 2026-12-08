<template>
  <div class="w-full space-y-2">
    <div class="flex flex-wrap gap-2" role="radiogroup" :aria-label="label">
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        role="radio"
        :aria-checked="model === option.value"
        class="inline-flex items-center gap-2 rounded-zf-md border px-3 py-1.5 text-sm transition-colors"
        :class="
          model === option.value
            ? 'border-zp bg-zp/10 font-medium text-zp'
            : 'border-border bg-surface text-regular hover:border-border-dark'
        "
        @click="model = option.value"
      >
        <span
          class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
          :class="model === option.value ? 'border-zp bg-zp' : 'border-border-dark'"
        >
          <span v-if="model === option.value" class="h-1.5 w-1.5 rounded-full bg-white" />
        </span>
        {{ option.label }}
      </button>
    </div>
    <p v-if="currentDescription" class="text-xs text-secondary">{{ currentDescription }}</p>
  </div>
</template>

<script setup lang="ts">
export interface RuleOption {
  value: string
  label: string
  description?: string
}

const props = defineProps<{
  label: string
  options: RuleOption[]
}>()

const model = defineModel<string>()

const currentDescription = computed(
  () => props.options.find((option) => option.value === model.value)?.description ?? ''
)
</script>
