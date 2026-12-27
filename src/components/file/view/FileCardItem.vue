<template>
  <div
    class="zf-file-card__item group"
    :class="[`zf-file-card__item--${size}`, { 'select-row': selected }]"
    data-file-card-item
    :title="item.displayName || item.name"
    :data-file-type="item.type"
    :data-file-name="item.name"
    :data-path="item.path"
    :data-file-locate-target="locateTarget ? '' : undefined"
    @keydown.enter.stop
    @keydown.space.stop
    @contextmenu.prevent="emit('contextmenu', $event)"
  >
    <button
      v-if="checkSelectable(item)"
      type="button"
      class="zf-file-card__selection-toggle"
      :class="{ 'is-selected': selected }"
      :aria-label="selected ? '取消选择' : '选择'"
      :aria-pressed="selected"
      :title="selected ? '取消选择' : '选择'"
      @mousedown.stop
      @dblclick.stop
      @click.stop="emit('select', $event)"
    >
      <span class="zf-file-card__selection-mark zf-glass--chip" aria-hidden="true">
        <i-lucide-check />
      </span>
    </button>
    <FolderPasswordBadge
      v-if="item.passwordProtected"
      :item="item"
      :share-mode="shareMode"
      class="zf-file-card__pwd-badge zf-glass--chip"
    />
    <FavoriteStar
      v-if="showFavorite"
      :favorited="favorited"
      class="zf-file-card__fav-star zf-glass--chip"
      :class="{ 'has-pwd-badge': item.passwordProtected }"
      @toggle="emit('favorite')"
    />
    <div class="zf-file-card__icon-wrapper">
      <div class="zf-file-card__icon">
        <FileOpeningSpinner v-if="opening" class="h-full w-full" />
        <FileThumbnail
          v-else
          :file-name="item.displayName || item.name"
          :name="'file-type-' + item.icon"
          :src="item.thumbnailUrl"
          class="h-full w-full rounded-zf-md"
        />
      </div>
    </div>
    <div class="zf-file-card__info">
      <button
        type="button"
        class="zf-file-card__name zf-file-card__open"
        data-file-card-open
        :aria-label="'打开 ' + (item.displayName || item.name)"
        @click="emit('click')"
        @dblclick="emit('dblclick')"
        @keydown.enter.stop.prevent="activate"
        @keydown.space.stop.prevent="activate"
      >
        <FileDisplayName
          v-if="item.type === 'FILE'"
          :name="item.displayName || item.name"
          :compact-name="
            compactName || gridFileName(item.displayName || item.name, size === 'small')
          "
          :preserve-tail="false"
        />
        <template v-else>{{ item.displayName || item.name }}</template>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { gridFileName } from '~/utils/file-display-name'
import type { FileListItem } from '~/stores/file-data'
import FileThumbnail from '~/components/file/FileThumbnail.vue'
import FileDisplayName from '~/components/file/view/FileDisplayName.vue'
import FileOpeningSpinner from '~/components/file/view/FileOpeningSpinner.vue'
import FolderPasswordBadge from '~/components/file/view/FolderPasswordBadge.vue'
import FavoriteStar from '~/components/file/view/FavoriteStar.vue'

import { checkSelectable, isSelected } from '~/composables/file/useFileSelect'

const props = withDefaults(
  defineProps<{
    item: FileListItem
    compactName?: string
    shareMode: boolean
    locateTarget: boolean
    showFavorite: boolean
    favorited: boolean
    size?: 'small' | 'default' | 'large'
    opening?: boolean
  }>(),
  { size: 'default', opening: false }
)

const selected = computed(() => isSelected(props.item))

const emit = defineEmits<{
  contextmenu: [event: MouseEvent]
  click: []
  dblclick: []
  activate: []
  select: [event: MouseEvent]
  favorite: []
}>()

const activate = (event: KeyboardEvent) => {
  if (!event.repeat) emit('activate')
}
</script>

<style scoped lang="scss">
.zf-file-card__open {
  @apply border-0 bg-transparent p-0;
  font: inherit;

  &::after {
    content: '';
    @apply absolute inset-0 rounded-zf-xl;
  }

  &:focus-visible {
    @apply outline-none;

    &::after {
      @apply outline outline-2 -outline-offset-2 outline-zp;
    }
  }
}

.zf-file-card__item {
  @apply relative flex cursor-pointer flex-col items-center overflow-visible rounded-zf-xl border border-zf-edge bg-surface shadow-zf-card transition-[background-color,border-color,box-shadow] duration-300 ease-in-out;

  &:hover {
    @apply bg-zf-hover shadow-zf-card-hover;
  }

  &.select-row {
    @apply bg-zp/10;
  }

  &.zf-file-locate--flash {
    @apply zf-flash-ring;
  }

  .zf-file-card__icon-wrapper {
    @apply flex w-full flex-1 items-center justify-center transition-transform duration-300;
  }

  .zf-file-card__icon {
    @apply flex items-center justify-center drop-shadow-sm filter;
    svg {
      @apply h-full w-full object-contain;
    }
  }

  .zf-file-card__info {
    @apply box-border flex w-full items-start justify-center px-3 pb-3 text-center;
    height: 3.5em;
  }

  .zf-file-card__name {
    @apply line-clamp-2 min-w-0 max-w-full break-all text-sm leading-snug text-regular transition-colors duration-200;
  }

  .zf-file-card__selection-toggle {
    @apply pointer-events-none absolute right-3 top-3 z-20 flex h-6 w-6 scale-90 items-center justify-center rounded-full opacity-0 transition-[opacity,transform] duration-200;

    &:focus-visible {
      @apply pointer-events-auto scale-100 opacity-100 outline outline-2 outline-zp;
    }
  }

  .zf-file-card__selection-mark {
    @apply flex size-full items-center justify-center rounded-full border shadow-sm transition-[background-color,border-color,box-shadow] duration-200;
    border-color: var(--el-border-color);
    color: transparent;

    svg {
      @apply h-3.5 w-3.5;
      opacity: 0;
      transform: scale(0.9);
      transition:
        opacity 0.2s ease,
        transform 0.2s ease;
    }
  }

  &:hover .zf-file-card__selection-toggle,
  .zf-file-card__selection-toggle.is-selected {
    @apply pointer-events-auto scale-100 opacity-100;
  }

  .zf-file-card__selection-toggle.is-selected .zf-file-card__selection-mark {
    @apply border-zp bg-zp text-on-zp;
    box-shadow:
      0 0 0 2px rgb(var(--zf-surface-rgb) / 0.9),
      0 6px 18px rgb(var(--zfile-primary-rgb) / 0.28);

    svg {
      opacity: 1;
      transform: scale(1);
    }
  }

  .dark & {
    &.select-row {
      background-color: var(--zf-file-selection-bg);

      &:hover {
        background-color: var(--zf-file-selection-hover-bg);
      }

      .zf-file-card__name {
        @apply text-primary;
      }
    }

    .zf-file-card__selection-toggle.is-selected .zf-file-card__selection-mark {
      border-color: var(--zf-file-selection-check-bg);
      background-color: var(--zf-file-selection-check-bg);
      color: var(--zf-file-selection-check-ink);
    }
  }

  .zf-file-card__fav-star {
    @apply absolute left-2.5 top-2.5 z-20 rounded-full opacity-0 shadow-sm;

    &.has-pwd-badge {
      left: 2.75rem;
    }

    &.is-favorited {
      @apply opacity-100;
    }

    &:focus-visible {
      @apply scale-100 opacity-100;
    }
  }

  &:hover .zf-file-card__fav-star {
    @apply opacity-100;
  }
}

@media (pointer: coarse), (hover: none) {
  .zf-file-card__item .zf-file-card__selection-toggle {
    @apply pointer-events-auto right-1.5 top-1.5 size-8 scale-100 opacity-100;

    .zf-file-card__selection-mark,
    &.is-selected .zf-file-card__selection-mark {
      @apply size-[18px] shadow-none;
    }

    &:not(.is-selected) .zf-file-card__selection-mark {
      border-color: var(--el-text-color-secondary);
    }
  }

  .zf-file-card__item .zf-file-card__fav-star {
    opacity: 1;
  }
}

.zf-file-card__pwd-badge {
  @apply pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full p-1 shadow-sm;
}

.zf-file-card__item--small {
  @apply pt-3;

  .zf-file-card__icon {
    @apply h-10 w-10;
  }

  .zf-file-card__info {
    @apply px-2 pb-2;
    height: 3em;
  }

  .zf-file-card__name {
    @apply text-xs;
  }
}

.zf-file-card__item--default {
  @apply pt-5;

  .zf-file-card__icon {
    @apply h-16 w-16;
  }
}

.zf-file-card__item--large {
  @apply pt-8;

  .zf-file-card__icon {
    @apply h-24 w-24;
  }

  .zf-file-card__info {
    @apply px-4 pb-4;
    height: 4em;
  }

  .zf-file-card__name {
    @apply text-base font-medium;
  }
}
@media (pointer: coarse), (hover: none) {
  .zf-file-card__item--small {
    @apply pt-10;

    .zf-file-card__selection-toggle {
      @apply right-0.5 top-1;
    }

    .zf-file-card__fav-star,
    .zf-file-card__fav-star.has-pwd-badge {
      @apply left-1.5 top-2;
    }

    .zf-file-card__pwd-badge {
      @apply left-1 top-11;
    }
  }
}
</style>
