<template>
  <el-tooltip
    content="Pro 功能"
    :disabled="!item?.proLocked || Boolean(draggedKey)"
    :show-after="300"
    placement="top"
  >
    <div
      :data-menu-entry="entry.key"
      :data-menu-entry-zone="entry.zone"
      :data-sub-trigger="hasChildren ? entry.key : undefined"
      :data-menu-pro-locked="item?.proLocked ? '' : undefined"
      :class="[
        'zf-file-menu-customize__entry',
        {
          'opacity-25': draggedKey === entry.key,
          'zf-file-menu-customize__entry--compact': compact,
        },
      ]"
    >
      <div
        v-if="entry.separator"
        class="group relative flex h-2.5 items-center gap-2 px-2 text-secondary"
        draggable="true"
        tabindex="0"
        role="group"
        aria-label="分隔线"
        @dragstart.stop="emit('dragStart', entry.key, $event)"
      >
        <span data-menu-drag-handle class="flex h-full flex-1 touch-none items-center">
          <span class="h-px flex-1 bg-border" />
        </span>
        <button
          type="button"
          class="absolute right-0 rounded-zf-sm bg-overlay p-0.5 opacity-0 hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
          aria-label="移除分隔线"
          @click="emit('remove')"
        >
          <i-lucide-x class="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <MobileActionBarItem
        v-else-if="item && presentation === 'action-menu'"
        :action="{ ...item, subMenu: hasChildren }"
        tag="button"
        class="relative cursor-grab"
        draggable="true"
        draggable-handle
        :aria-label="item.label"
        :aria-description="item.proLocked ? 'Pro 功能' : undefined"
        :aria-haspopup="hasChildren ? 'dialog' : undefined"
        :aria-expanded="hasChildren ? expanded : undefined"
        @dragstart.stop="emit('dragStart', entry.key, $event)"
        @click="emit('expand', $event)"
      >
        <template #suffix>
          <i-lucide-pin
            v-if="item.noCollapse"
            class="size-3 shrink-0 text-placeholder"
            aria-label="固定显示"
          />
          <i-lucide-chevron-right
            v-if="hasChildren"
            class="size-4 shrink-0 text-secondary"
            aria-hidden="true"
          />
          <span v-if="item.proLocked" class="inline-flex shrink-0">
            <ProBadge locked variant="compact-split" />
          </span>
        </template>
      </MobileActionBarItem>
      <ActionBarSubMenuItem
        v-else-if="item && presentation === 'action-submenu'"
        :action="item"
        :mobile="mobile"
        draggable-handle
        draggable="true"
        :aria-description="item.proLocked ? 'Pro 功能' : undefined"
        @dragstart.stop="emit('dragStart', entry.key, $event)"
      >
        <template #suffix>
          <span v-if="item.proLocked" class="inline-flex shrink-0">
            <ProBadge locked variant="compact-split" />
          </span>
          <span v-if="placement" class="shrink-0 text-xs text-secondary">{{ placement }}</span>
        </template>
      </ActionBarSubMenuItem>
      <button
        v-else-if="item"
        type="button"
        class="zf-file-menu-customize__action group"
        :class="{
          'zf-menu-option': presentation === 'menu',
          'zf-file-menu-customize__action--bar': presentation === 'bar' || presentation === 'tiles',
          'zf-file-menu-customize__action--chip': presentation === 'chip',
          'zf-file-menu-customize__action--compact': compact,
          'zf-file-menu-customize__action--menu': presentation === 'menu',
          'zf-file-menu-customize__action--mobile': presentation === 'menu' && mobile,
          'zf-file-menu-customize__action--danger':
            presentation === 'menu' && item.key === 'delete',
          'zf-file-menu-customize__action--expanded':
            expanded && presentation !== 'bar' && presentation !== 'tiles',
        }"
        draggable="true"
        :aria-label="item.label"
        :aria-description="item.proLocked ? 'Pro 功能' : undefined"
        :aria-haspopup="hasChildren ? 'dialog' : undefined"
        :aria-expanded="hasChildren ? expanded : undefined"
        @dragstart.stop="emit('dragStart', entry.key, $event)"
        @click="emit('expand', $event)"
      >
        <template v-if="presentation === 'bar' || presentation === 'tiles'">
          <ActionBarButtonContent
            :icon="item.icon"
            :label="item.shortLabel || item.label"
            :has-children="hasChildren"
            draggable
          />
          <span v-if="item.proLocked" class="absolute right-0 top-0 inline-flex shrink-0">
            <ProBadge locked variant="compact-split" />
          </span>
          <i-lucide-pin
            v-if="item.noCollapse"
            class="absolute right-0 top-0 size-3 text-placeholder"
            aria-label="固定显示"
          />
        </template>
        <template v-else>
          <span
            v-if="item.icon"
            data-menu-drag-handle
            class="flex shrink-0 touch-none items-center justify-center"
          >
            <component
              :is="item.icon"
              :class="compact ? 'size-3.5' : 'size-4'"
              aria-hidden="true"
            />
          </span>
          <span
            class="flex min-w-0 max-w-full items-center gap-0.5"
            :class="{ 'flex-1': presentation === 'menu' }"
          >
            <span class="min-w-0" :class="presentation === 'menu' ? 'break-words' : 'truncate'">{{
              item.label
            }}</span>
            <i-lucide-pin
              v-if="item.noCollapse"
              class="size-3 shrink-0 text-placeholder"
              aria-label="固定显示"
            />
          </span>
          <i-lucide-chevron-right
            v-if="hasChildren"
            class="ml-auto size-3.5 shrink-0"
            aria-hidden="true"
          />
          <span
            v-if="item.shortcut && presentation === 'menu' && !mobile"
            class="ml-auto shrink-0 pl-4 text-xs text-secondary"
            >{{ item.shortcut }}</span
          >
          <span v-if="item.proLocked" class="ml-auto inline-flex shrink-0">
            <ProBadge locked variant="compact-split" />
          </span>
          <span v-if="placement" class="ml-auto shrink-0 text-xs text-secondary">{{
            placement
          }}</span>
        </template>
      </button>
    </div>
  </el-tooltip>
</template>

<script setup lang="ts">
import ActionBarButtonContent from '~/components/file/ActionBarButtonContent.vue'
import ActionBarSubMenuItem from '~/components/file/ActionBarSubMenuItem.vue'
import MobileActionBarItem from '~/components/file/MobileActionBarItem.vue'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import type {
  FileActionCatalogItem as ActionCatalogItem,
  MenuEditorEntry,
} from '~/types/action-bar'

withDefaults(
  defineProps<{
    entry: MenuEditorEntry
    item?: ActionCatalogItem
    presentation?: 'bar' | 'menu' | 'chip' | 'action-menu' | 'action-submenu' | 'tiles'
    draggedKey: string
    hasChildren?: boolean
    expanded?: boolean
    placement?: string
    compact?: boolean
    mobile?: boolean
  }>(),
  { presentation: 'menu', item: undefined, placement: undefined, compact: false }
)
const emit = defineEmits<{
  dragStart: [key: string, event: DragEvent]
  expand: [event: MouseEvent]
  remove: []
}>()
</script>

<style scoped>
.zf-file-menu-customize__entry {
  @apply min-w-0 rounded-zf-sm;
}
.zf-file-menu-customize__entry--compact {
  @apply max-w-full;
}
.zf-file-menu-customize__action {
  @apply flex w-full cursor-grab select-none items-center gap-2.5 rounded-zf-sm px-2 py-1.5 text-left text-sm leading-none text-regular hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zp;
}
.zf-file-menu-customize__action--expanded {
  @apply bg-zp/10 text-zp hover:bg-zp/10;
}
.zf-file-menu-customize__action--menu {
  @apply py-2 leading-snug text-primary;
  min-height: 36px;
  padding-inline: 9px;
  overflow-wrap: anywhere;
}
.zf-file-menu-customize__action--menu.zf-file-menu-customize__action--expanded {
  @apply bg-zf-hover text-primary hover:bg-zf-hover;
}
.zf-file-menu-customize__action--mobile {
  @apply px-3 py-2.5;
  min-height: 44px;
  font-size: 15px;
}
.zf-file-menu-customize__action--danger {
  @apply text-danger;
}
.zf-file-menu-customize__action--bar {
  @apply relative flex-none flex-col gap-1.5 border-none bg-transparent p-0 hover:bg-transparent;
  width: var(--menu-button-width);
}
.zf-file-menu-customize__action--bar > span {
  max-width: 100%;
}
.zf-file-menu-customize__action--chip {
  @apply border border-border-light px-2.5 text-xs;
}
.zf-file-menu-customize__action--compact {
  @apply gap-1.5 px-1.5 text-xs;
}
.zf-file-menu-customize__action--compact.zf-file-menu-customize__action--chip {
  @apply flex-wrap gap-1 p-1;
}
@media (prefers-reduced-motion: no-preference) {
  .zf-file-menu-customize__action {
    transition:
      background-color 120ms ease-out,
      color 120ms ease-out;
  }
}
</style>
