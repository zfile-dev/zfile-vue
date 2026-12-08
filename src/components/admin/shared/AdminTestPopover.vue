<template>
  <el-popover
    v-model:visible="open"
    trigger="click"
    placement="bottom-end"
    :width="width"
    :popper-style="{
      maxWidth: 'calc(100vw - 32px)',
      maxHeight: 'calc(100dvh - 32px)',
      overflowY: 'auto',
    }"
    :popper-options="{
      modifiers: [
        { name: 'preventOverflow', options: { padding: 16, tether: false, altAxis: true } },
        { name: 'flip', options: { padding: 16 } },
      ],
    }"
    @show="emit('show')"
    @after-enter="focusInput"
  >
    <template #reference>
      <slot name="reference"></slot>
    </template>
    <div class="space-y-2" :data-testid="testId">
      <div class="flex items-center justify-between gap-2">
        <label :for="inputId" class="text-xs text-secondary">{{ label }}</label>
        <slot name="label-action"></slot>
      </div>
      <slot :input-id="inputId"></slot>
      <p class="min-h-5 text-xs leading-5" aria-live="polite">
        <slot name="result"></slot>
      </p>
    </div>
  </el-popover>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    testId?: string
    width?: number
  }>(),
  {
    testId: undefined,
    width: 340,
  }
)

const emit = defineEmits<{
  show: []
}>()

const open = defineModel<boolean>('open', { default: false })

const inputId = useId()

const focusInput = () => document.getElementById(inputId)?.focus()
</script>
