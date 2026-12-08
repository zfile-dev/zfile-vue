<template>
  <ZImage
    v-if="icon"
    :src="imageSourceToSrc(icon)"
    :preview-src-list="clickPreview ? [imageSourceToSrc(icon)] : []"
    inline
    class="inline-block"
    :style="{ width: size + 'px', height: size + 'px' }"
  ></ZImage>
</template>

<script setup lang="ts">
import ZImage from '~/components/common/ZImage.vue'
defineProps({
  icon: {
    type: String,
    required: true,
  },
  clickPreview: {
    type: Boolean,
    default: true,
  },
  size: {
    type: Number,
    default: 32,
  },
})

function imageSourceToSrc(svg: string) {
  if (svg.indexOf('<svg') !== -1) {
    const base64 = btoa(unescape(encodeURIComponent(svg)))
    return 'data:image/svg+xml;base64,' + base64
  } else if (svg.startsWith('http') || svg.startsWith('https')) {
    return svg
  } else if (!svg.startsWith('data:image')) {
    return 'data:image/jpeg;base64,' + svg
  } else {
    return svg
  }
}
</script>
