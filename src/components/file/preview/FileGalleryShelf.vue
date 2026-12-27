<template>
  <section class="zf-gallery-shelf" aria-label="文件夹与文件" data-testid="gallery-file-shelf">
    <h2 v-if="items.length > 0" class="mb-2.5 flex items-center gap-2 text-xs text-secondary">
      <span class="font-medium text-regular">文件夹与文件</span>
      <span>{{ items.length }} 项</span>
    </h2>
    <div
      ref="grid"
      :style="{ paddingTop: visible.before + 'px', paddingBottom: visible.after + 'px' }"
      class="grid grid-cols-2 gap-2.5"
      :class="backItem ? 'lg:grid-cols-5' : 'lg:grid-cols-4'"
    >
      <button
        v-if="backItem && visible.start === 0"
        type="button"
        class="zf-gallery-grid__col zf-gallery-shelf__back"
        :class="{ 'zf-file-row--opening': isOpening?.(backItem) }"
        :title="`返回${backItem.name}`"
        :data-file-type="backItem.type"
        :data-path="backItem.path"
        data-gallery-navigation
        data-testid="gallery-parent-directory"
        @mousedown.stop
        @click.stop="emit('open', backItem, $event)"
      >
        <FileOpeningSpinner v-if="isOpening?.(backItem)" class="h-8 w-8 lg:h-9 lg:w-9" />
        <SiteFileIcon v-else name="file-type-back" class="h-8 w-8 shrink-0 lg:h-9 lg:w-9" />
        <span
          class="flex min-w-0 flex-1 items-center justify-between gap-2 lg:flex-col lg:items-start lg:justify-center lg:gap-1"
        >
          <span class="shrink-0 text-sm font-medium text-regular">返回上一级</span>
          <span class="truncate text-xs text-secondary">{{ backItem.name }}</span>
        </span>
      </button>
      <article
        v-for="item in shownItems"
        :key="`${item.type}:${item.path}:${item.name}`"
        :ref="(el) => emit('itemRef', el as Element | null, item)"
        data-file-item="file"
        class="zf-gallery-grid__col zf-gallery-shelf__item"
        :class="{
          'zf-gallery-shelf__item--selected': isSelected(item),
          'zf-file-row--opening': isOpening?.(item),
        }"
        :data-file-type="item.type"
        :data-file-name="item.name"
        :data-path="item.path"
        :data-file-locate-target="isLocateRow(item) ? '' : undefined"
        @contextmenu.prevent="emit('contextmenu', item, $event)"
      >
        <button
          type="button"
          class="zf-gallery-shelf__open"
          :title="item.name"
          @click="emit('open', item, $event)"
        >
          <FileOpeningSpinner v-if="isOpening?.(item)" class="h-8 w-8 lg:h-9 lg:w-9" />
          <FileThumbnail
            v-else
            :file-name="item.displayName || item.name"
            :name="`file-type-${item.icon}`"
            :src="item.thumbnailUrl"
            class="h-8 w-8 shrink-0 lg:h-9 lg:w-9"
          />
          <span class="flex min-w-0 flex-1 flex-col gap-1 pr-5">
            <span class="truncate text-sm font-medium text-regular">{{ item.name }}</span>
            <span class="text-xs text-secondary">
              {{ item.type === 'FOLDER' ? '文件夹' : sizeText(item) }}
            </span>
          </span>
        </button>
        <button
          v-if="checkSelectable(item)"
          type="button"
          class="zf-gallery-shelf__selection"
          :class="{ 'zf-gallery-shelf__selection--selected': isSelected(item) }"
          :aria-label="isSelected(item) ? `取消选择 ${item.name}` : `选择 ${item.name}`"
          :aria-pressed="isSelected(item)"
          @mousedown.stop
          @dblclick.stop
          @click.stop="emit('select', item, $event)"
        >
          <i-heroicons-check class="h-3.5 w-3.5" />
        </button>
        <div class="zf-gallery-shelf__favorite">
          <slot name="favorite" :item="item" />
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { FileListItem } from '~/stores/file-data'
import FileThumbnail from '~/components/file/FileThumbnail.vue'
import FileOpeningSpinner from '~/components/file/view/FileOpeningSpinner.vue'

import { checkSelectable } from '~/composables/file/useFileSelect'
import { useFileGrid } from '~/composables/file/useFileViewport'
const props = defineProps<{
  items: FileListItem[]
  backItem: FileListItem | null
  isSelected: (_item: FileListItem) => boolean
  isLocateRow: (_item: FileListItem) => boolean
  sizeText: (_item: FileListItem) => string
  isOpening?: (_item: FileListItem) => boolean
}>()

const grid = ref<HTMLElement | null>(null)
const { visible, reveal } = useFileGrid(
  grid,
  () => (props.backItem ? [props.backItem, ...props.items] : props.items),
  74,
  'shelf'
)
const shownItems = computed(() => visible.value.items.filter((item) => item.type !== 'BACK'))
defineExpose({ reveal })

const emit = defineEmits<{
  open: [_item: FileListItem, _event: MouseEvent]
  select: [_item: FileListItem, _event: MouseEvent]
  contextmenu: [_item: FileListItem, _event: MouseEvent]
  itemRef: [_element: Element | null, _item: FileListItem]
}>()
</script>

<style scoped lang="scss">
.zf-gallery-shelf__back,
.zf-gallery-shelf__item {
  @apply min-w-0 rounded-zf-md border border-border-light bg-surface;
}

.zf-gallery-shelf__back {
  @apply col-span-2 flex items-center gap-3 px-3 py-2 text-left transition-colors hover:border-border-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp lg:col-span-1 lg:px-4 lg:py-3;
}

.zf-gallery-shelf__item {
  @apply relative;

  &--selected {
    @apply border-zp ring-1 ring-inset ring-zp;
  }

  &:hover .zf-gallery-shelf__selection,
  &:focus-within .zf-gallery-shelf__selection {
    @apply opacity-100;
  }

  &.zf-file-locate--flash {
    @apply zf-flash-ring;
  }
}

.zf-gallery-shelf__open {
  @apply flex h-full w-full items-center gap-2 rounded-zf-md px-3 py-3 text-left transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp lg:gap-3 lg:px-4;
  min-height: 72px;
}

.zf-gallery-shelf__selection {
  @apply absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-surface text-transparent opacity-0 transition-opacity duration-200 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;

  &--selected {
    @apply border-zp bg-zp text-on-zp opacity-100;
  }
}

.zf-gallery-shelf__favorite {
  @apply absolute bottom-1.5 right-1.5;
}

@media (pointer: coarse) {
  .zf-gallery-shelf__selection {
    @apply opacity-100;
  }
}

@media (prefers-reduced-motion: reduce) {
  .zf-gallery-shelf__back,
  .zf-gallery-shelf__open,
  .zf-gallery-shelf__selection {
    transition: none;
  }
}

.zf-gallery-shelf__back.zf-file-row--opening,
.zf-gallery-shelf__item.zf-file-row--opening {
  @apply border-zp/35 bg-zp/10;
}
</style>
