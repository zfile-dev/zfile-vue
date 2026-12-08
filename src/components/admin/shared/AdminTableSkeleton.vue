<template>
  <div class="animate-pulse" role="status" aria-label="表格内容加载中">
    <div
      v-for="row in rows + 1"
      :key="row"
      class="flex border-b"
      :class="
        row === 1
          ? 'zf-admin-table-skeleton__head border-border-light'
          : 'border-border-extra-light'
      "
      :style="{ height: `${row === 1 ? headerHeight : rowHeight}px` }"
    >
      <div
        v-for="(section, sectionIndex) in sections"
        :key="sectionIndex"
        class="flex"
        :class="sectionIndex === 0 ? 'min-w-0 flex-1 overflow-hidden' : 'shrink-0'"
      >
        <div
          v-for="(col, colIndex) in section"
          :key="colIndex"
          class="flex min-w-0 items-center px-3"
          :class="JUSTIFY_CLASS[col.align ?? (col.type === 'checkbox' ? 'center' : 'left')]"
          :style="cellStyle(col)"
        >
          <template v-if="row === 1">
            <div v-if="col.type === 'checkbox'" class="h-3.5 w-3.5 rounded-zf-sm bg-border"></div>
            <div
              v-else-if="col.label ?? true"
              class="h-3 w-12 max-w-full rounded-zf-sm bg-border"
            ></div>
          </template>

          <div
            v-else-if="col.type === 'checkbox'"
            class="h-3.5 w-3.5 rounded-zf-sm bg-border"
          ></div>
          <div v-else-if="col.type === 'badge'" class="h-5 w-14 rounded-full bg-border"></div>
          <div v-else-if="col.type === 'switch'" class="h-5 w-10 rounded-full bg-border"></div>
          <div
            v-else-if="col.type === 'input'"
            class="h-8 w-full rounded-zf-md border border-border-light bg-zf-tile"
          ></div>
          <div
            v-else-if="col.type === 'actions'"
            class="flex items-center gap-2"
            :class="{ '[@media(hover:hover)]:invisible': col.hoverActions }"
          >
            <div v-for="i in 3" :key="i" class="h-4 w-4 rounded-zf-sm bg-border"></div>
          </div>
          <div v-else class="flex w-full min-w-0 items-center gap-2.5">
            <div v-if="col.type === 'avatar'" class="h-6 w-6 shrink-0 rounded-full bg-border"></div>
            <div
              v-else-if="col.type === 'file'"
              class="h-8 w-8 shrink-0 rounded-zf-md bg-border"
            ></div>
            <div class="flex min-w-0 flex-1 flex-col" :class="ITEMS_CLASS[col.align ?? 'left']">
              <div
                class="h-3.5 rounded-zf-sm bg-border"
                :class="TEXT_WIDTHS[(row + colIndex) % TEXT_WIDTHS.length]"
              ></div>
              <div
                v-if="(col.lines ?? (col.type === 'file' ? 2 : 1)) === 2"
                class="mt-2 h-3 rounded-zf-sm bg-border"
                :class="SUB_WIDTHS[(row + colIndex) % SUB_WIDTHS.length]"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'

const props = withDefaults(
  defineProps<{
    columns: AdminTableSkeletonColumn[]
    rows?: number
    rowHeight?: number
    headerHeight?: number
  }>(),
  {
    rows: 8,
    rowHeight: 53,
    headerHeight: 48,
  }
)

const TEXT_WIDTHS = ['w-3/5', 'w-4/5', 'w-1/2', 'w-2/3']
const SUB_WIDTHS = ['w-2/5', 'w-1/2', 'w-1/3', 'w-2/5']
const JUSTIFY_CLASS = { left: 'justify-start', center: 'justify-center', right: 'justify-end' }
const ITEMS_CLASS = { left: 'items-start', center: 'items-center', right: 'items-end' }

const sections = computed(() => {
  const main = props.columns.filter((col) => col.fixed !== 'right')
  const fixed = props.columns.filter((col) => col.fixed === 'right')
  return fixed.length ? [main, fixed] : [main]
})

const cellStyle = (col: AdminTableSkeletonColumn) => {
  if (col.width) return { flex: `0 0 ${col.width}px` }
  const minWidth = col.minWidth ?? 80
  return { flex: `${minWidth} 0 ${minWidth}px` }
}
</script>
