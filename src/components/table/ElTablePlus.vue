<template>
  <ElTable
    v-if="isNotMobile"
    ref="elTableRef"
    v-bind="props"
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
    <template v-for="(item, i) in props.data" :key="item.id">
      <section class="zf-table-plus__record border-b border-border-light p-4 last:border-b-0">
        <ElForm label-position="left" label-width="88px">
          <ElCheckbox
            v-if="isNeedSelection"
            v-model="item['_checked']"
            label="选中"
            @change="handleSelectionChange"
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
import { isNotMobile } from '~/utils'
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
  _checked?: boolean
}

type ColumnVNodeLike = {
  props?: {
    type?: string
    label?: string
    prop?: string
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

const props = withDefaults(defineProps<TableProps<TableRow>>(), {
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

const selectionChange = (selection: TableRow[]) => {
  emit('selection-change', selection)
}

const isNeedSelection = computed(() => {
  if (slots['default'] == null) {
    return false
  }
  return slots['default']().some((item) => toColumnVNodeLike(item).props?.type === 'selection')
})

const handleSelectionChange = () => {
  const selection = props.data.filter((item) => item['_checked'])
  selectionChange(selection)
}

const elTableRef = ref<TableInstance | null>(null)
const getSelectionRows = (): TableRow[] => {
  if (isNotMobile.value) {
    return (elTableRef.value?.getSelectionRows() || []) as TableRow[]
  }
  return props.data.filter((item) => item._checked)
}

const clearSelection = () => {
  props.data.forEach((item) => {
    item._checked = false
  })
  if (isNotMobile.value) {
    elTableRef.value?.clearSelection()
  } else {
    selectionChange([])
  }
}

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
