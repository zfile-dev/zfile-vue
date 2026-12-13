<template>
  <AdminRadioCardGroup
    :model-value="modelValue"
    :options="cards"
    :label="label"
    :test-id-prefix="testIdPrefix"
    class="gap-2"
    :class="{ 'sm:grid-cols-2': columns === 2 }"
    card-class="gap-1.5 rounded-zf-md p-3"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #badge="{ option }">
      <ZStatusBadge v-if="option.recommended" type="primary" size="sm">推荐</ZStatusBadge>
    </template>
  </AdminRadioCardGroup>
</template>

<script setup lang="ts" generic="T extends string">
import AdminRadioCardGroup from '~/components/admin/shared/AdminRadioCardGroup.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import type { SsoChoiceOption } from '../ssoMeta'

const props = withDefaults(
  defineProps<{
    modelValue: T
    options: SsoChoiceOption<T>[]
    label: string
    columns?: 1 | 2
    testIdPrefix?: string
  }>(),
  { columns: 1, testIdPrefix: undefined }
)

const cards = computed(() => props.options.map((option) => ({ ...option, title: option.label })))

const emit = defineEmits<{
  'update:modelValue': [_value: T]
}>()
</script>
