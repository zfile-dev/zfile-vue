<template>
  <ElTableColumn v-if="isNotMobile && props.type === 'selection'" v-bind="columnProps" />
  <ElTableColumn v-else-if="isNotMobile" v-bind="columnProps">
    <template #default="slotScope">
      <slot :row="slotScope.row" :index="slotScope.$index" :column="slotScope.column">
        <div>
          {{ slotScope.row[props.prop ?? ''] }}
        </div>
      </slot>
    </template>
    <template #header>
      <slot name="header" :column="props">
        {{ props.label }}
      </slot>
    </template>
  </ElTableColumn>
  <div v-else class="el-table-plus-mobile-cell w-full">
    <slot :row="props.scope.row" :index="props.scope.$index">
      <div>
        {{ props.scope.row[props.prop ?? ''] }}
      </div>
    </slot>
  </div>
</template>

<script setup lang="ts">
import { isNotMobile } from '~/utils'
import { ElTableColumn } from 'element-plus'

defineOptions({
  inheritAttrs: false,
})

const props = defineProps({
  type: {
    type: String,
    default: 'default',
  },
  label: {
    type: String,
    default: undefined,
  },
  className: {
    type: String,
    default: undefined,
  },
  labelClassName: {
    type: String,
    default: undefined,
  },
  property: {
    type: String,
    default: undefined,
  },
  prop: {
    type: String,
    default: undefined,
  },
  width: {
    type: [String, Number],
    default: '',
  },
  minWidth: {
    type: [String, Number],
    default: '',
  },
  renderHeader: {
    type: Function,
    default: undefined,
  },
  sortable: {
    type: [Boolean, String],
    default: false,
  },
  sortMethod: {
    type: Function,
    default: undefined,
  },
  sortBy: {
    type: [String, Function, Array],
    default: undefined,
  },
  resizable: {
    type: Boolean,
    default: true,
  },
  columnKey: {
    type: String,
    default: undefined,
  },
  align: {
    type: String,
    default: undefined,
  },
  headerAlign: {
    type: String,
    default: undefined,
  },
  showOverflowTooltip: {
    type: [Boolean, Object],
    default: undefined,
  },
  fixed: {
    type: [Boolean, String],
    default: undefined,
  },
  formatter: {
    type: Function,
    default: undefined,
  },
  selectable: {
    type: Function,
    default: undefined,
  },
  reserveSelection: {
    type: Boolean,
    default: undefined,
  },
  filterMethod: {
    type: Function,
    default: undefined,
  },
  filteredValue: {
    type: Array,
    default: undefined,
  },
  filters: {
    type: Array,
    default: undefined,
  },
  filterPlacement: {
    type: String,
    default: undefined,
  },
  filterMultiple: {
    type: Boolean,
    default: true,
  },
  filterClassName: {
    type: String,
    default: undefined,
  },
  index: {
    type: [Number, Function],
    default: undefined,
  },
  sortOrders: {
    type: Array,
    default: () => ['ascending', 'descending', null],
    validator: (val: unknown[]) => {
      return val.every((order) => (['ascending', 'descending', null] as unknown[]).includes(order))
    },
  },
  scope: {
    type: Object,
    default: () => ({}),
  },
})

const columnProps = computed(() => props as unknown as Parameters<typeof ElTableColumn>[0])
</script>
