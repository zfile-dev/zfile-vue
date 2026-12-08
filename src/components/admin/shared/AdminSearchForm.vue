<template>
  <TableSearchForm
    ref="searchFormRef"
    form-class="zf-admin-search-form"
    row-class="zf-admin-search-form__row"
    :size="globalConfigStore.adminSearch.size"
    :label-width="labelWidth"
    :label-position="globalConfigStore.adminSearch.labelPosition"
    :column-span="globalConfigStore.adminSearch.spanSize"
    :model-value="modelValue"
    :loading="loading"
    @search="emit('search')"
    @reset="emit('reset')"
  >
    <slot></slot>
  </TableSearchForm>
</template>

<script setup lang="ts">
import TableSearchForm from '~/components/table/TableSearchForm.vue'
import useGlobalConfigStore from '~/stores/global-config'

const globalConfigStore = useGlobalConfigStore()

withDefaults(
  defineProps<{
    modelValue: Record<string, unknown>
    loading?: boolean
    labelWidth?: string | number
  }>(),
  {
    loading: false,
    labelWidth: 80,
  }
)

const emit = defineEmits<{
  (_e: 'search'): void
  (_e: 'reset'): void
}>()

const searchFormRef = ref<InstanceType<typeof TableSearchForm>>()

defineExpose({
  formRef: computed(() => searchFormRef.value?.formRef),
  resetFields: () => searchFormRef.value?.resetFields(),
})
</script>
