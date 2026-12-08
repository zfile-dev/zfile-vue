<template>
  <div class="zf-share-permission-fields">
    <div class="zf-share-permission-fields__grid" role="group" aria-label="分享访问权限">
      <button
        v-for="option in options"
        :key="option.key"
        type="button"
        class="zf-share-permission-fields__tile"
        :class="{
          'is-checked': permission[option.key],
          'is-unavailable': !isAvailable(option.key),
        }"
        :aria-pressed="permission[option.key]"
        :aria-disabled="!isAvailable(option.key)"
        :data-share-permission="option.key"
        @click="togglePermission(option.key)"
      >
        <span class="zf-share-permission-fields__icon" aria-hidden="true">
          <component :is="option.icon" />
        </span>
        <span class="zf-share-permission-fields__name">{{ option.label }}</span>
        <span v-if="isAvailable(option.key)" class="zf-share-permission-fields__check" />
        <span v-else class="zf-share-permission-fields__lock">
          <i-heroicons-lock-closed-20-solid aria-hidden="true" />
          <span class="zf-share-permission-fields__lock-text">无权限</span>
        </span>
        <span
          class="zf-share-permission-fields__hint"
          :class="{ 'is-warning': needsDownload(option.key) }"
        >
          {{ hintOf(option.key, option.description) }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { SharePermission, SharePermissionKey } from '~/types/share'
import {
  SHARE_PERMISSION_OPTIONS,
  isDownloadDependentSharePermission,
  updateSharePermission,
} from '~/utils/share-permission'
import EyeIcon from '~icons/heroicons/eye'
import ArrowDownTrayIcon from '~icons/heroicons/arrow-down-tray'
import RectangleStackIcon from '~icons/heroicons/rectangle-stack'
import ArchiveBoxIcon from '~icons/heroicons/archive-box'

const props = withDefaults(
  defineProps<{
    available?: Partial<SharePermission> | null
  }>(),
  {
    available: null,
  }
)

const permission = defineModel<SharePermission>({ required: true })

const ICONS: Record<SharePermissionKey, typeof EyeIcon> = {
  preview: EyeIcon,
  download: ArrowDownTrayIcon,
  batchDownload: RectangleStackIcon,
  packageDownload: ArchiveBoxIcon,
}

const options = SHARE_PERMISSION_OPTIONS.map((option) => ({ ...option, icon: ICONS[option.key] }))

const isAvailable = (key: SharePermissionKey) => !props.available || !!props.available[key]

const needsDownload = (key: SharePermissionKey) =>
  isDownloadDependentSharePermission(key) && !permission.value.download && isAvailable(key)

const hintOf = (key: SharePermissionKey, description: string) => {
  if (!isAvailable(key)) return '你在该存储源没有此权限'
  if (needsDownload(key)) return '勾选后会同时允许下载'
  return description
}

const togglePermission = (key: SharePermissionKey) => {
  if (!isAvailable(key)) return
  permission.value = updateSharePermission(permission.value, key, !permission.value[key])
}
</script>

<style scoped lang="scss">
.zf-share-permission-fields {
  @apply w-full;
  container-type: inline-size;
}

.zf-share-permission-fields__grid {
  @apply grid grid-cols-1 gap-2.5;
}

.zf-share-permission-fields__tile {
  @apply relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start gap-x-3 rounded-zf-md border border-border-light bg-surface py-3.5 pl-4 pr-9 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp;

  &:hover {
    @apply border-border;
  }

  &.is-checked {
    @apply border-zp bg-zp/10 ring-1 ring-inset ring-zp;
  }

  &.is-unavailable {
    @apply cursor-not-allowed border-dashed bg-zf-tile;
  }
}

.zf-share-permission-fields__icon {
  @apply row-span-2 flex size-9 items-center justify-center rounded-zf-md bg-zp/10 text-zp transition-colors;

  svg {
    @apply size-5;
  }

  .is-checked & {
    @apply bg-zp text-on-zp;
  }

  .is-unavailable & {
    @apply bg-border-lighter text-placeholder;
  }
}

.zf-share-permission-fields__name {
  @apply min-w-0 whitespace-nowrap text-sm font-semibold text-primary;

  .is-unavailable & {
    @apply text-placeholder;
  }
}

.zf-share-permission-fields__hint {
  @apply mt-0.5 min-w-0 text-xs leading-5 text-secondary;
  text-wrap: balance;

  &.is-warning {
    @apply text-warning;
  }

  .is-unavailable & {
    @apply text-placeholder;
  }
}

.zf-share-permission-fields__check {
  @apply absolute right-3 top-3 flex size-[18px] items-center justify-center rounded-full border-[1.5px] border-border transition-colors;

  .is-checked & {
    @apply border-zp bg-zp;

    &::after {
      content: '';
      @apply block h-2 w-1 border-b-2 border-r-2 border-white;
      transform: rotate(45deg) translate(-1px, -1px);
    }
  }
}

.zf-share-permission-fields__lock {
  @apply absolute right-3 top-3 flex items-center gap-0.5 text-xs text-placeholder;

  svg {
    @apply size-3;
  }
}

@container (min-width: 400px) {
  .zf-share-permission-fields__grid {
    @apply grid-cols-2;
  }
}

@container (min-width: 720px) {
  .zf-share-permission-fields__grid {
    @apply grid-cols-4;
  }

  .zf-share-permission-fields__tile {
    @apply grid-cols-[auto_minmax(0,1fr)_auto] gap-x-2 p-3;
  }

  .zf-share-permission-fields__icon {
    @apply row-span-1 size-7 self-center;
  }

  .zf-share-permission-fields__name {
    @apply self-center;
  }

  .zf-share-permission-fields__check,
  .zf-share-permission-fields__lock {
    @apply static self-center;
  }

  .zf-share-permission-fields__lock-text {
    @apply sr-only;
  }

  .zf-share-permission-fields__hint {
    @apply col-span-3 mt-2;
  }
}
</style>
