<template>
  <ElTable
    v-if="showTable"
    ref="elTableRef"
    v-bind="tableProps"
    @sort-change="handleSortChange"
    @selection-change="selectionChange"
  >
    <slot></slot>
    <template v-if="$slots.empty" #empty>
      <slot name="empty"></slot>
    </template>
  </ElTable>
  <div v-else class="h-full w-full overflow-auto">
    <slot v-if="!props.data?.length" name="empty"></slot>
    <div
      v-else-if="isNeedSelection"
      class="flex items-center justify-between gap-2 border-b border-border-light bg-zf-tile px-4 py-1"
    >
      <ElCheckbox
        label="本页全选"
        :disabled="!selectableRows.length"
        :model-value="!!selectableRows.length && selected.size === selectableRows.length"
        :indeterminate="selected.size > 0 && selected.size < selectableRows.length"
        @change="selectPage"
      />
      <span v-if="selected.size" class="text-xs text-secondary">已选 {{ selected.size }} 项</span>
    </div>
    <slot v-if="props.data.length" name="card-header" />
    <template
      v-for="(item, i) in props.data"
      :key="selectionKey ? String(item[selectionKey]) : item.id"
    >
      <section class="zf-table-plus__record border-b border-border-light p-4 last:border-b-0">
        <slot
          v-if="$slots.record"
          name="record"
          :row="item"
          :index="i"
          :selected="selected.has(item)"
          :toggle="() => toggle(item)"
        />
        <ElForm v-else label-position="left" label-width="88px">
          <ElCheckbox
            v-if="isNeedSelection"
            :disabled="!canSelect(item, i)"
            :model-value="selected.has(item)"
            label="选中"
            @change="toggle(item)"
          />
          <template v-for="citem in $slots['default']?.()" :key="citem">
            <template v-if="citem.props">
              <template v-if="citem.props.type === 'index'"> </template>
              <template v-else-if="citem.props.type === 'expand'"> </template>
              <template v-else-if="citem.props.type === 'selection'"> </template>
              <ElFormItem v-else :label="citem.props.label">
                <template v-if="hasHeaderSlot(citem)" #label>
                  <component :is="() => renderMobileHeader(citem)" />
                </template>
                <template v-if="citem && citem.children">
                  <component
                    :is="citem"
                    :scope="{ row: item, $index: i }"
                    :prop="citem.props.prop"
                  ></component>
                </template>
                <template v-else>
                  <component :is="citem" :scope="{ row: item, $index: i }"></component>
                </template>
              </ElFormItem>
            </template>
          </template>
        </ElForm>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { VNode } from 'vue'
import { useTableLayout } from '~/composables/useTableLayout'
import {
  ElTable,
  ElForm,
  ElFormItem,
  ElCheckbox,
  type TableInstance,
  type TableProps,
} from 'element-plus'

defineOptions({
  inheritAttrs: false,
})

type TableRow = Record<string, unknown> & {
  id?: string | number
}

type ColumnVNodeLike = {
  props?: {
    type?: string
    label?: string
    prop?: string
    selectable?: (row: TableRow, index: number) => boolean
  }
  children?: {
    header?: (_scope: { column: unknown }) => VNode[] | VNode | string
  }
}

const toColumnVNodeLike = (columnVNode: unknown): ColumnVNodeLike => {
  if (typeof columnVNode !== 'object' || columnVNode === null) {
    return {}
  }
  return columnVNode as ColumnVNodeLike
}

const props = withDefaults(
  defineProps<TableProps<TableRow> & { cardBelow?: number; selectionKey?: string }>(),
  {
    cardBelow: 0,
    selectionKey: '',
    data: () => [],
    fit: true,
    showHeader: true,
    selectOnIndeterminate: true,
    indent: 16,
    treeProps: () => {
      return {
        hasChildren: 'hasChildren',
        children: 'children',
        checkStrictly: false,
      }
    },
    style: () => ({}),
    className: '',
    tableLayout: 'fixed',
    scrollbarTabindex: void 0,
    allowDragLastColumn: true,
  }
)

const { showTable } = useTableLayout(() => props.cardBelow)
const tableProps = computed(() => {
  const { cardBelow: _cardBelow, selectionKey: _selectionKey, ...rest } = props
  return rest
})
const slots = useSlots()
const emit = defineEmits(['selection-change', 'sort-change'])

const hasHeaderSlot = (columnVNode: unknown) => {
  return typeof toColumnVNodeLike(columnVNode).children?.header === 'function'
}

const renderMobileHeader = (columnVNode: unknown) => {
  const normalized = toColumnVNodeLike(columnVNode)
  const headerSlot = normalized.children?.header
  if (typeof headerSlot !== 'function') {
    return normalized.props?.label ?? ''
  }
  return headerSlot({
    column: normalized.props,
  })
}

const handleSortChange = (..._args: unknown[]) => {
  emit('sort-change', ..._args)
}

let restoringSelection = false
const selectionChange = (selection: TableRow[]) => {
  if (restoringSelection) return
  if (props.selectionKey && showTable.value) selected.value = new Set(selection)
  emit('selection-change', selection)
}

const selectionColumn = computed(
  () =>
    slots
      .default?.()
      .map(toColumnVNodeLike)
      .find((item) => item.props?.type === 'selection')?.props
)
const isNeedSelection = computed(() => !!selectionColumn.value)
const canSelect = (row: TableRow, index: number) =>
  selectionColumn.value?.selectable?.(row, index) ?? true
const selectableRows = computed(() =>
  selectionColumn.value?.selectable ? props.data.filter(canSelect) : props.data
)

const selected = shallowRef(new Set<TableRow>())
const selectPage = (checked: string | number | boolean) => {
  selected.value = new Set(checked ? selectableRows.value : [])
  selectionChange([...selected.value])
}
const toggle = (item: TableRow) => {
  if (selectionColumn.value?.selectable && !canSelect(item, props.data.indexOf(item))) return
  const next = new Set(selected.value)
  if (next.has(item)) next.delete(item)
  else next.add(item)
  selected.value = next
  selectionChange(props.data.filter((row) => next.has(row)))
}

const elTableRef = ref<TableInstance | null>(null)
const getSelectionRows = (): TableRow[] =>
  showTable.value
    ? (elTableRef.value?.getSelectionRows() ?? [])
    : props.data.filter((row) => selected.value.has(row))

const clearSelection = () => {
  selected.value = new Set()
  if (showTable.value) elTableRef.value?.clearSelection()
  else selectionChange([])
}

watch([showTable, () => props.data], ([table, rows], [previous, oldRows]) => {
  if (rows === oldRows && props.selectionKey) return
  if (table !== previous || selected.value.size) {
    selected.value = new Set()
    selectionChange([])
  }
})

// 表格每次重新挂载都有独立的勾选状态，恢复期间不向外发送中间结果。
watch(
  elTableRef,
  (table) => {
    const key = props.selectionKey
    if (!table || !key || !selected.value.size) return
    const keys = new Set([...selected.value].map((row) => row[key]))
    restoringSelection = true
    try {
      for (const row of props.data) {
        if (keys.has(row[key])) table.toggleRowSelection(row, true)
      }
    } finally {
      restoringSelection = false
    }
  },
  { flush: 'post' }
)
defineExpose({
  getSelectionRows,
  clearSelection,
})
</script>

<style scoped>
.zf-table-plus__record :deep(.el-form-item) {
  margin-top: 0;
  margin-bottom: 12px;
  padding-bottom: 0;
  border: 0;
}
.zf-table-plus__record :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}
.zf-table-plus__record :deep(.el-form-item__content) {
  min-width: 0;
}
.zf-table-plus__record :deep(.el-form-item__label) {
  color: var(--el-text-color-secondary);
}
</style>
