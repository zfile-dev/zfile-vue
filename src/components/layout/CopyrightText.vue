<template>
  <span v-if="parts.length">
    <template v-for="(part, index) in parts" :key="index">
      <a
        v-if="part.href"
        :href="part.href"
        target="_blank"
        rel="noopener noreferrer"
        class="text-secondary transition-colors hover:text-regular hover:underline"
        >{{ part.text }}</a
      >
      <span v-else>{{ part.text }}</span>
    </template>
  </span>
</template>

<script setup lang="ts">
const props = defineProps({
  content: {
    type: String,
    default: '',
  },
})

const parts = computed(() => {
  const content = props.content?.trim()
  if (!content) return []

  const formattedContent = content.replaceAll('{{year}}', String(new Date().getFullYear()))
  const linkPattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
  const result = []
  let lastIndex = 0
  let match

  while ((match = linkPattern.exec(formattedContent)) !== null) {
    if (match.index > lastIndex) {
      result.push({ text: formattedContent.slice(lastIndex, match.index) })
    }
    result.push({ text: match[1], href: match[2] })
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < formattedContent.length) {
    result.push({ text: formattedContent.slice(lastIndex) })
  }
  return result
})
</script>
