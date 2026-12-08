<template>
  <button
    type="button"
    role="menuitem"
    class="zf-menu-option zf-file-contextmenu-action"
    :class="{
      'zf-file-contextmenu-action--expanded': expanded,
      'zf-file-contextmenu-action--danger': action.key === 'delete',
      'zf-file-contextmenu-action--mobile': mobile,
    }"
    :data-contextmenu-action="action.key"
    :disabled="action.disabled"
    :aria-haspopup="action.children ? 'menu' : undefined"
    :aria-expanded="action.children ? expanded : undefined"
    :aria-current="action.isActive ? 'true' : undefined"
    @click="emit('select', action)"
    @pointerenter="emit('hover', action, $event)"
  >
    <component :is="action.icon" v-if="action.icon" class="size-4 shrink-0" aria-hidden="true" />
    <span v-else class="size-4 shrink-0" />
    <span class="min-w-0 flex-1 break-words">
      <span>{{ action.label }}</span>
      <small
        v-if="action.disabled && action.disabledReason"
        class="mt-1 block text-xs text-secondary"
      >
        {{ action.disabledReason }}
      </small>
    </span>
    <i-mdi-chevron-right
      v-if="action.children"
      class="size-4 shrink-0 text-secondary"
      aria-hidden="true"
    />
    <i-mdi-check v-else-if="action.isActive" class="size-4 shrink-0 text-zp" aria-hidden="true" />
    <kbd
      v-else-if="action.shortcut && !mobile"
      class="ml-auto shrink-0 font-sans text-xs text-secondary"
    >
      {{ action.shortcut }}
    </kbd>
  </button>
</template>

<script setup lang="ts">
import type { ContextMenuAction } from '~/types/context-menu'

defineOptions({ name: 'ContextMenuActionNode' })

withDefaults(defineProps<{ action: ContextMenuAction; expanded?: boolean; mobile?: boolean }>(), {
  expanded: false,
  mobile: false,
})
const emit = defineEmits<{
  select: [action: ContextMenuAction]
  hover: [action: ContextMenuAction, event: PointerEvent]
}>()
</script>

<style scoped>
.zf-file-contextmenu-action {
  @apply leading-snug focus-visible:bg-zf-hover disabled:text-secondary;
  min-height: 36px;
  overflow-wrap: anywhere;
}
.zf-file-contextmenu-action--expanded {
  @apply bg-zf-hover;
}
.zf-file-contextmenu-action--danger:not(:disabled) {
  @apply text-danger;
}
.zf-file-contextmenu-action--mobile {
  @apply px-3 py-2.5;
  min-height: 44px;
  font-size: 15px;
}
@media (prefers-reduced-motion: reduce) {
  .zf-file-contextmenu-action {
    transition: none;
  }
}
</style>
