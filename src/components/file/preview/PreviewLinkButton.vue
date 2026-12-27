<template>
  <button type="button" aria-label="复制预览链接" title="复制预览链接" @click="copy">
    <i-lucide-link class="size-4" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { copyToClipboard } from '~/utils'
import { previewLocation } from '~/utils/preview-page'

const props = defineProps<{ name: string }>()
const router = useRouter()
const route = useRoute()
function copy() {
  const viewer = route.query.viewer
  const location = previewLocation(
    route,
    props.name,
    undefined,
    typeof viewer === 'string' ? viewer : undefined
  )
  const url = new URL(router.resolve(location).href, window.location.origin)
  return copyToClipboard(url.href, '预览链接已复制')
}
</script>
