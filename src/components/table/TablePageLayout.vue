<template>
  <div
    class="zf-table-page-layout"
    :class="[rootClass, { 'zf-table-page-layout--embedded': embedded }]"
  >
    <div
      v-if="showSearch && $slots.search"
      class="zf-table-page-layout__search"
      :class="searchClass"
    >
      <slot name="search"></slot>
    </div>

    <div v-if="showTools && $slots.tools" class="zf-table-page-layout__tools" :class="toolsClass">
      <slot name="tools"></slot>
    </div>

    <div class="zf-table-page-layout__table" :class="tableClass">
      <slot></slot>
    </div>

    <div
      v-if="showPagination && $slots.pagination"
      class="zf-table-page-layout__pagination"
      :class="paginationClass"
    >
      <slot name="pagination"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
type TablePageLayoutSlots = {
  search?: () => unknown
  tools?: () => unknown
  default?: () => unknown
  pagination?: () => unknown
}

defineSlots<TablePageLayoutSlots>()

withDefaults(
  defineProps<{
    showSearch?: boolean
    showTools?: boolean
    showPagination?: boolean
    embedded?: boolean
    rootClass?: string
    searchClass?: string
    toolsClass?: string
    tableClass?: string
    paginationClass?: string
  }>(),
  {
    showSearch: true,
    showTools: true,
    showPagination: true,
    embedded: false,
    rootClass: '',
    searchClass: '',
    toolsClass: '',
    tableClass: '',
    paginationClass: '',
  }
)
</script>

<style scoped>
.zf-table-page-layout {
  @apply flex min-w-0 flex-col;
}

.zf-table-page-layout__search {
  @apply mb-4;
}

.zf-table-page-layout__tools {
  @apply mb-3;
}

.zf-table-page-layout__table {
  @apply min-w-0;
}

.zf-table-page-layout__pagination {
  @apply mt-4;
}

.zf-table-page-layout--embedded {
  @apply min-h-0 flex-1 overflow-hidden;
}

.zf-table-page-layout--embedded .zf-table-page-layout__search,
.zf-table-page-layout--embedded .zf-table-page-layout__tools,
.zf-table-page-layout--embedded .zf-table-page-layout__pagination {
  @apply flex-none;
}

.zf-table-page-layout--embedded .zf-table-page-layout__search {
  @apply mb-2;
}

.zf-table-page-layout--embedded .zf-table-page-layout__tools {
  @apply mb-2;
}

.zf-table-page-layout--embedded .zf-table-page-layout__table {
  @apply flex min-h-0 flex-1 flex-col overflow-hidden;
}
</style>
