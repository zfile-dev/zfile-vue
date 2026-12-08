<template>
  <span
    class="zf-admin-storage-icon"
    :class="{
      'zf-icon-tile zf-admin-storage-icon--tile': tile,
      'zf-admin-storage-icon--wordmark': type === 'minio',
      'zf-admin-storage-icon--inactive': inactive,
    }"
    :style="{ fontSize: (tile ? 36 : size) + 'px' }"
    :role="label || inactive ? 'img' : undefined"
    :aria-label="inactive ? (label ? label + '，已停用' : '已停用') : label"
    :aria-hidden="label || inactive ? undefined : true"
  >
    <img v-if="src" :src="src" alt="" class="zf-admin-storage-icon__logo" />
    <CircleStackIcon v-else class="zf-admin-storage-icon__logo text-secondary" />
  </span>
</template>

<script setup lang="ts">
import CircleStackIcon from '~icons/heroicons/circle-stack'
import { getStorageIcon } from '~/utils/storage-icon'

const props = withDefaults(
  defineProps<{
    type?: string
    label?: string
    inactive?: boolean
    size?: number
    tile?: boolean
  }>(),
  { type: undefined, label: undefined, size: 16 }
)
const src = computed(() => (props.type ? getStorageIcon(props.type) : undefined))
</script>

<style scoped>
.zf-admin-storage-icon {
  @apply relative inline-flex max-w-full shrink-0 items-center justify-center align-middle;
  color-scheme: light;
}
html.dark .zf-admin-storage-icon {
  color-scheme: dark;
}
.zf-admin-storage-icon__logo {
  width: 1em;
  height: 1em;
  object-fit: contain;
}
.zf-admin-storage-icon--wordmark .zf-admin-storage-icon__logo {
  width: 1.61em;
}
.zf-admin-storage-icon--tile {
  @apply h-16 w-16;
}
.zf-admin-storage-icon--inactive::after {
  --badge-size: clamp(10px, 0.53em, 19px);
  --bar: max(1.5px, calc(var(--badge-size) * 0.13));
  content: '';
  position: absolute;
  width: var(--badge-size);
  height: var(--badge-size);
  bottom: -2px;
  right: -2px;
  border-radius: 50%;
  color: #66400a;
  background:
    linear-gradient(currentColor, currentColor) 36% center / var(--bar) 42% no-repeat,
    linear-gradient(currentColor, currentColor) 64% center / var(--bar) 42% no-repeat,
    #ffdfa3;
  box-shadow: 0 0 0 1px var(--el-bg-color);
}
html.dark .zf-admin-storage-icon--inactive::after {
  color: #ffda91;
  background-color: #553c1d;
}
</style>
