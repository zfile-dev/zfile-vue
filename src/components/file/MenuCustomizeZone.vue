<template>
  <div
    :data-menu-zone="zone"
    :data-menu-parent="parentKey"
    :data-drop-horizontal="
      ['menu', 'action-menu', 'action-submenu'].includes(presentation) ? undefined : ''
    "
    :data-drop-wrapped="presentation === 'chip' || presentation === 'tiles' ? '' : undefined"
    class="zf-file-menu-customize__zone"
    :class="{
      'zf-file-menu-customize__zone--bar': presentation === 'bar',
      'zf-file-menu-customize__zone--chips': presentation === 'chip',
      'zf-file-menu-customize__zone--framed': framed,
      'zf-file-menu-customize__zone--action-menu': presentation === 'action-menu',
      'zf-file-menu-customize__zone--tiles': presentation === 'tiles',
      'zf-file-menu-customize__zone--action-submenu': presentation === 'action-submenu',
    }"
  >
    <MenuCustomizeRow
      v-for="entry in entries"
      :key="entry.key"
      :entry="entry"
      :item="itemFor(entry)"
      :presentation="presentation"
      :dragged-key="draggedKey"
      :has-children="catalog.some((item) => item.parentKey === entry.key)"
      :expanded="activeParent === entry.key"
      :compact="compact"
      :mobile="mobile"
      @drag-start="(key, event) => emit('dragStart', key, event)"
      @expand="(event) => emit('expand', entry.key, event)"
      @remove="emit('remove', entry.key)"
    />
    <span v-if="!entries.length" class="pointer-events-none px-2 py-3 text-xs text-placeholder">{{
      emptyText
    }}</span>
    <slot />
  </div>
</template>

<script setup lang="ts">
import MenuCustomizeRow from '~/components/file/MenuCustomizeRow.vue'
import { computed } from 'vue'
import type {
  FileActionCatalogItem as ActionCatalogItem,
  MenuEditorEntry,
  MenuEditorZone,
} from '~/types/action-bar'
const props = withDefaults(
  defineProps<{
    zone: MenuEditorZone
    entries: MenuEditorEntry[]
    catalog: ActionCatalogItem[]
    draggedKey: string
    presentation?: 'bar' | 'menu' | 'chip' | 'action-menu' | 'action-submenu' | 'tiles'
    parentKey?: string
    activeParent?: string
    emptyText?: string
    framed?: boolean
    compact?: boolean
    mobile?: boolean
  }>(),
  {
    presentation: 'menu',
    emptyText: '拖入操作',
    parentKey: undefined,
    compact: false,
    activeParent: undefined,
  }
)
const emit = defineEmits<{
  dragStart: [key: string, event: DragEvent]
  expand: [key: string, event: MouseEvent]
  remove: [key: string]
}>()
const catalogMap = computed(() => new Map(props.catalog.map((item) => [item.key, item])))
const itemFor = (entry: MenuEditorEntry) => {
  if (entry.separator) return undefined
  const item = catalogMap.value.get(entry.key)
  if (!item) throw new Error(`找不到菜单操作：${entry.key}`)
  return item
}
</script>

<style scoped>
.zf-file-menu-customize__zone {
  @apply flex min-h-12 flex-col gap-0.5 rounded-zf-sm;
}
.zf-file-menu-customize__zone--bar {
  @apply flex-row items-start gap-4 overflow-x-auto overscroll-x-contain;
}
.zf-file-menu-customize__zone--tiles {
  @apply flex-row flex-wrap items-start gap-x-4 gap-y-3;
}
.zf-file-menu-customize__zone--chips {
  @apply flex-row flex-wrap gap-2;
}
.zf-file-menu-customize__zone--action-menu {
  @apply gap-2;
}
.zf-file-menu-customize__zone--action-submenu {
  @apply gap-1;
}
.zf-file-menu-customize__zone--framed {
  @apply rounded-zf-md border border-border p-2;
}
</style>
