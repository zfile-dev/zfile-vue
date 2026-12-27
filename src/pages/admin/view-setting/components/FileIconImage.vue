<template>
  <img v-if="url" :src="url" alt="" class="object-contain" draggable="false" />
  <SiteFileIcon v-else :name="name" :preview="preview" />
</template>
<script setup lang="ts">
import SiteFileIcon from '~/components/SiteFileIcon.vue'
import type { FileIconRule } from '~/types/file-icon'
import { resolveFileIcon } from '~/utils/file-icons'
import { useIconDrafts } from '../file-icon-drafts'
const props = defineProps<{ name: string; preview: { rule?: FileIconRule; dark: boolean } }>()
const drafts = useIconDrafts()
const url = computed(() => {
  const { rule, dark } = props.preview
  const asset = drafts.get(resolveFileIcon(props.name, rule, dark).hash)
  return asset?.[dark ? 'dark' : 'light']
})
</script>
