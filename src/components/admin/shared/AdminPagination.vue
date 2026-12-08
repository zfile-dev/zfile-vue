<template>
  <div class="zf-admin-pagination">
    <span v-if="!isMobile && total > 0" class="zf-admin-pagination__summary">
      第 <b>{{ rangeText }}</b> 条，共 <b>{{ total.toLocaleString() }}</b> 条
    </span>
    <el-pagination
      :background="isMobile"
      :page-size="limit"
      :layout="isMobile ? globalConfigStore.adminTable.pager.layout : 'sizes, prev, pager, next'"
      :size="globalConfigStore.adminTable.pager.size"
      :pager-count="globalConfigStore.adminTable.pager.pagerCount"
      :current-page="page"
      :page-sizes="pageSizes"
      :total="total"
      @current-change="handleCurrentChange"
      @size-change="handleSizeChange"
    />
  </div>
</template>

<script setup lang="ts">
import { isMobile } from '~/utils'
import useGlobalConfigStore from '~/stores/global-config'

const globalConfigStore = useGlobalConfigStore()

const props = withDefaults(
  defineProps<{
    page: number
    limit?: number
    total: number
    pageSizes?: number[]
  }>(),
  {
    limit: undefined,
    pageSizes: () => [10, 50, 100, 200, 1000, 99999999],
  }
)

const emit = defineEmits<{
  (_e: 'update:page', _value: number): void
  (_e: 'update:limit', _value: number): void
  (_e: 'change'): void
}>()

const rangeText = computed(() => {
  const size = props.limit ?? 10
  const start = (props.page - 1) * size + 1
  const end = Math.min(props.page * size, props.total)
  return `${start.toLocaleString()}–${end.toLocaleString()}`
})

const handleCurrentChange = (val: number) => {
  emit('update:page', val)
  emit('change')
}

const handleSizeChange = (val: number) => {
  emit('update:limit', val)
  emit('update:page', 1)
  emit('change')
}
</script>

<style scoped>
.zf-admin-pagination {
  @apply flex flex-wrap items-center justify-end gap-x-4 gap-y-2;
}

.zf-admin-pagination__summary {
  @apply mr-auto text-sm text-secondary;

  b {
    @apply font-medium tabular-nums text-primary;
  }
}
</style>
