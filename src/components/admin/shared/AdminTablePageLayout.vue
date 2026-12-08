<template>
  <TablePageLayout
    root-class="zf-admin-table-page"
    search-class="zf-admin-table-page__search"
    tools-class="zf-admin-table-page__tools"
    table-class="zf-admin-table-page__table"
    :show-search="showSearch"
    :show-tools="showTools"
    :show-pagination="false"
    :embedded="embedded"
  >
    <template v-if="$slots.search" #search><slot name="search"></slot></template>
    <template v-if="$slots.tools" #tools><slot name="tools"></slot></template>
    <div
      class="zf-admin-table-page__frame"
      :class="{
        'zf-admin-table-page__frame--footer': hasFooter,
        'zf-admin-table-page__frame--embedded': embedded,
      }"
    >
      <slot></slot>
      <div v-if="hasFooter" class="zf-admin-table-page__pagination">
        <slot name="pagination"></slot>
      </div>
    </div>
  </TablePageLayout>
</template>

<script setup lang="ts">
import TablePageLayout from '~/components/table/TablePageLayout.vue'

type AdminTablePageLayoutSlots = {
  search?: () => any
  tools?: () => any
  default?: () => any
  pagination?: () => any
}

const slots = defineSlots<AdminTablePageLayoutSlots>()

const props = withDefaults(
  defineProps<{
    showSearch?: boolean
    showTools?: boolean
    showPagination?: boolean
    embedded?: boolean
  }>(),
  {
    showSearch: true,
    showTools: true,
    showPagination: true,
    embedded: false,
  }
)

const hasFooter = computed(() => props.showPagination && Boolean(slots.pagination))
</script>
