<template>
  <span v-if="!raw" class="text-placeholder">—</span>
  <AdminRawValuePopover v-else title="Referer 原值" copy-label="Referer" :value="raw" :rows="rows">
    <span class="zf-admin-cell-main zf-admin-cell-main--plain font-mono text-xs">{{ host }}</span>
  </AdminRawValuePopover>
</template>

<script setup lang="ts">
import AdminRawValuePopover from '~/components/admin/shared/AdminRawValuePopover.vue'

const props = defineProps<{
  value?: string | null
}>()

const raw = computed(() => (props.value ?? '').trim())

const parsedUrl = computed(() => {
  try {
    return new URL(raw.value)
  } catch {
    return null
  }
})

const decodedPath = computed(() => {
  const url = parsedUrl.value
  if (!url) return ''
  const path = `${url.pathname}${url.search}`
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
})

const host = computed(() => parsedUrl.value?.host || raw.value)

const rows = computed(() =>
  parsedUrl.value
    ? [
        { label: '域名', value: parsedUrl.value.host },
        { label: '路径', value: decodedPath.value },
      ]
    : []
)
</script>
