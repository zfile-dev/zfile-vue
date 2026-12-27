<template>
  <div
    class="max-h-full animate-pulse overflow-hidden motion-reduce:animate-none"
    role="status"
    aria-label="表格内容加载中"
  >
    <DefineCell v-slot="{ col, index }">
      <div v-if="col.type === 'checkbox'" class="h-3.5 w-3.5 rounded-zf-sm bg-border"></div>
      <div v-else-if="col.type === 'badge'" class="h-5 w-14 rounded-full bg-border"></div>
      <div v-else-if="col.type === 'switch'" class="h-5 w-10 rounded-full bg-border"></div>
      <div
        v-else-if="col.type === 'input'"
        class="h-8 w-full rounded-zf-md border border-border-light bg-zf-tile"
      ></div>
      <div
        v-else-if="col.type === 'actions' || col.type === 'buttons'"
        class="flex max-w-full items-center"
        :class="[
          col.type === 'buttons' ? 'gap-1' : 'gap-2',
          { '[@media(hover:hover)]:invisible': col.hoverActions && showTable },
        ]"
      >
        <div
          v-for="i in col.actionCount ?? 1"
          :key="i"
          class="bg-border"
          :class="
            col.type === 'buttons'
              ? 'h-7 w-[54px] rounded-zf-md max-sm:h-8'
              : 'size-4 rounded-zf-sm'
          "
        ></div>
      </div>
      <div v-else class="flex w-full min-w-0 items-center gap-2.5">
        <div v-if="col.type === 'avatar'" class="h-6 w-6 shrink-0 rounded-full bg-border"></div>
        <div v-else-if="col.type === 'file'" class="h-8 w-8 shrink-0 rounded-zf-md bg-border"></div>
        <div class="flex min-w-0 flex-1 flex-col" :class="ITEMS_CLASS[col.align ?? 'left']">
          <div
            class="h-3.5 rounded-zf-sm bg-border"
            :class="TEXT_WIDTHS[index % TEXT_WIDTHS.length]"
          ></div>
          <div
            v-for="line in (col.lines ?? (col.type === 'file' ? 2 : 1)) - 1"
            :key="line"
            class="mt-2 h-3 rounded-zf-sm bg-border"
            :class="SUB_WIDTHS[index % SUB_WIDTHS.length]"
          ></div>
        </div>
      </div>
    </DefineCell>
    <template v-if="!showTable || (card && cardBelow === undefined)">
      <div
        v-if="selectable"
        class="flex h-10 items-center gap-2 border-b border-border-light bg-zf-tile px-4"
      >
        <SkeletonCell :col="{ type: 'checkbox' }" :index="0" />
        <div class="h-3 w-16 rounded-zf-sm bg-border"></div>
      </div>
      <div
        v-if="sortHeader"
        class="flex h-12 items-center justify-end gap-2 border-b border-border-light bg-zf-tile px-4"
      >
        <div class="h-8 w-28 rounded-zf-md bg-border"></div>
        <div class="h-8 w-16 rounded-zf-md bg-border"></div>
      </div>
      <div
        v-for="row in rows"
        :key="row"
        class="flex gap-3 p-4"
        :class="
          card?.separated
            ? 'my-4 rounded-zf-lg border border-zf-edge'
            : 'border-b border-border-light last:border-b-0'
        "
        :style="card && { minHeight: card.height + 'px' }"
      >
        <div v-if="selectable" class="pt-2">
          <SkeletonCell :col="{ type: 'checkbox' }" :index="0" />
        </div>
        <div v-if="card" class="flex min-w-0 flex-1 flex-col justify-between gap-2">
          <div class="flex items-center gap-3">
            <SkeletonCell :col="{ type: card.identity, lines: 2 }" :index="row" />
            <div v-if="card.trailing" class="shrink-0">
              <SkeletonCell :col="{ type: card.trailing }" :index="row" />
            </div>
          </div>
          <div v-for="n in card.fields" :key="n" class="flex items-center gap-3">
            <div class="h-3 w-12 shrink-0 rounded-zf-sm bg-border"></div>
            <div class="min-w-0 flex-1">
              <div
                class="h-3 rounded-zf-sm bg-border"
                :class="TEXT_WIDTHS[(row + n) % TEXT_WIDTHS.length]"
              ></div>
            </div>
          </div>
        </div>
        <div v-else class="min-w-0 flex-1 space-y-4">
          <div v-for="(col, i) in fields" :key="i" class="flex min-h-8 items-center gap-3">
            <div class="w-20 shrink-0">
              <div v-if="col.label !== false" class="h-3 w-12 rounded-zf-sm bg-border"></div>
            </div>
            <SkeletonCell :col="col" :index="row + i" />
          </div>
        </div>
      </div>
    </template>
    <template v-else>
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
            class="flex min-w-0 items-center"
            :class="
              col.type === 'checkbox'
                ? 'justify-center'
                : ['px-3', JUSTIFY_CLASS[col.align ?? 'left']]
            "
            :style="cellStyle(col)"
          >
            <template v-if="row === 1">
              <div v-if="col.type === 'checkbox'" class="h-3.5 w-3.5 rounded-zf-sm bg-border"></div>
              <div
                v-else-if="col.label ?? true"
                class="h-3 w-12 max-w-full rounded-zf-sm bg-border"
              ></div>
            </template>

            <SkeletonCell v-else :col="col" :index="row + colIndex" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useTableLayout } from '~/composables/useTableLayout'
import type { AdminTableSkeletonCard, AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'

const props = withDefaults(
  defineProps<{
    columns: AdminTableSkeletonColumn[]
    rows?: number
    rowHeight?: number
    headerHeight?: number
    cardBelow?: number
    card?: AdminTableSkeletonCard
    sortHeader?: boolean
  }>(),
  {
    rows: 8,
    rowHeight: 53,
    headerHeight: 48,
    card: undefined,
    cardBelow: undefined,
  }
)

const [DefineCell, SkeletonCell] = createReusableTemplate<{
  col: AdminTableSkeletonColumn
  index: number
}>()
const { showTable } = useTableLayout(() => props.cardBelow)
const selectable = computed(() => props.columns.some((col) => col.type === 'checkbox'))
const fields = computed(() => props.columns.filter((col) => col.type !== 'checkbox'))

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
