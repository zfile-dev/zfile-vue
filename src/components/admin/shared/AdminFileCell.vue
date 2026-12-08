<template>
  <span class="zf-admin-cell-identity">
    <span class="zf-admin-file-cell__tile">
      <FileTypeIcon :name="iconName" class="h-5 w-5" aria-hidden="true" />
    </span>
    <span class="zf-admin-cell-stack">
      <span class="zf-admin-cell-main">
        <span class="truncate" :title="normalizedPath">{{ displayName }}</span>
        <slot name="tools"></slot>
      </span>
      <span class="zf-admin-cell-sub" :title="normalizedPath">
        <slot name="sub">{{ displayDir }}</slot>
      </span>
    </span>
  </span>
</template>

<script setup lang="ts">
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import { formatPathForDisplay, getFileIconName } from '~/utils'

const props = withDefaults(
  defineProps<{
    path?: string | null
    name?: string
    iconName?: string
    folder?: boolean
  }>(),
  {
    path: '',
    name: '',
    iconName: '',
    folder: false,
  }
)

const normalizedPath = computed(() => (props.path ?? '').replace(/\/+$/, '') || '/')

const displayName = computed(() => {
  if (props.name) return props.name
  const segments = normalizedPath.value.split('/').filter(Boolean)
  return segments[segments.length - 1] || formatPathForDisplay('/')
})

const displayDir = computed(() => {
  const index = normalizedPath.value.lastIndexOf('/')
  return formatPathForDisplay(index > 0 ? normalizedPath.value.slice(0, index) : '/')
})

const iconName = computed(
  () =>
    `file-type-${getFileIconName({ type: props.folder ? 'FOLDER' : 'FILE', name: props.iconName || displayName.value })}`
)
</script>

<style scoped>
.zf-admin-file-cell__tile {
  @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-md bg-zf-tile;
}
</style>
