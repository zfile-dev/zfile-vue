<template>
  <img
    v-if="src && failed !== src"
    :key="src"
    :src="src"
    class="zf-site-file-icon"
    alt=""
    draggable="false"
    @error="failed = src"
  />
  <FileTypeIcon v-else :name="'file-type-' + resolved.builtin" />
</template>

<script setup lang="ts">
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import useStorageConfigStore from '~/stores/storage-config'
import useGlobalConfigStore from '~/stores/global-config'
import useDarks from '~/composables/useDarks'
import { siteFileIcon, fileIconUrl, resolveFileIcon } from '~/utils/file-icons'
import type { FileIconRule } from '~/types/file-icon'

const props = defineProps<{
  name: string
  fileName?: string
  preview?: { rule?: FileIconRule; dark: boolean }
}>()
const storage = useStorageConfigStore()
const global = useGlobalConfigStore()
const { isDark } = useDarks()
const failed = ref('')
const dark = computed(() => props.preview?.dark ?? isDark.value)
const resolved = computed(() => {
  const key = props.name.replace(/^file-type-/, '')
  const target = props.preview
    ? { name: key, rule: props.preview.rule }
    : siteFileIcon(storage.fileIcons, key, props.fileName)
  return resolveFileIcon(target.name, target.rule, dark.value)
})
const src = computed(() =>
  resolved.value.hash ? fileIconUrl(global.serverAddress, resolved.value.hash, dark.value) : ''
)
watch(src, () => {
  failed.value = ''
})
</script>

<style scoped>
:global(:where(.zf-site-file-icon)) {
  width: 1em;
  height: 1em;
  object-fit: contain;
}
</style>
