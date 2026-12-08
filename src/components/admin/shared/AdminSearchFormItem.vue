<template>
  <TableSearchFormItem :label="label" :prop="prop" :span="globalConfigStore.adminSearch.spanSize">
    <slot></slot>
  </TableSearchFormItem>
</template>

<script setup lang="ts">
import TableSearchFormItem from '~/components/table/TableSearchFormItem.vue'
import useGlobalConfigStore from '~/stores/global-config'

const globalConfigStore = useGlobalConfigStore()

defineProps<{
  label: string
  prop?: string
}>()
</script>
