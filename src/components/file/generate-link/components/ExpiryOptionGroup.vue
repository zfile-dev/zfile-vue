<template>
  <div class="w-full space-y-3">
    <div class="flex items-center justify-between gap-3">
      <span class="text-sm font-medium text-secondary">快捷选择</span>
      <button
        v-if="showManage"
        type="button"
        class="link inline-flex items-center gap-1 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-not-allowed disabled:text-placeholder"
        :disabled="disabled"
        @click="emit('manage')"
      >
        <i-mdi-cog-outline class="h-4 w-4" aria-hidden="true" />
        管理选项
      </button>
    </div>

    <div class="zf-expiry-options" role="group" :aria-label="groupLabel">
      <button
        v-for="(option, index) in options"
        :key="`${option.value}-${index}`"
        type="button"
        class="zf-expiry-options__item"
        :class="{ 'is-active': modelValue === option.value }"
        :aria-pressed="modelValue === option.value"
        :disabled="disabled"
        @click="emit('select', option.value)"
      >
        {{ option.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface ExpiryOption {
  value: number
  label: string
}

withDefaults(
  defineProps<{
    options: ExpiryOption[]
    modelValue: number | null | undefined
    groupLabel: string
    showManage?: boolean
    disabled?: boolean
  }>(),
  {
    showManage: false,
    disabled: false,
  }
)

const emit = defineEmits<{
  select: [value: number]
  manage: []
}>()
</script>

<style scoped>
.zf-expiry-options {
  @apply grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5;
}

.zf-expiry-options__item {
  @apply min-h-10 rounded-zf-md border border-border-light bg-surface px-2.5 py-1.5 text-sm text-regular transition-[border-color,box-shadow,color] hover:border-zp hover:text-zp focus-visible:border-zp focus-visible:text-zp focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60;
}

.zf-expiry-options__item.is-active {
  @apply border-zp font-semibold text-zp ring-1 ring-inset ring-zp;
}
</style>
