<template>
  <span
    :class="{ 'flex min-w-0 max-w-full whitespace-nowrap': preserveTail }"
    :title="name"
    :aria-label="compactName ? name : undefined"
  >
    <span
      v-for="(parts, section) in sections"
      :key="section"
      :class="{
        truncate: preserveTail && section === 0,
        'flex shrink-0 justify-end overflow-hidden': section === 1,
        'max-w-[70%]': section === 1 && name.length > 16,
        'max-w-full': section === 1 && name.length <= 16,
      }"
    >
      <span :class="{ 'shrink-0': section === 1 }">
        <template v-for="(part, i) in parts" :key="i">
          <mark v-if="part.hit" class="zf-file-table__hit bg-transparent font-semibold text-zp">{{
            part.text
          }}</mark>
          <template v-else>{{ part.text }}</template>
        </template>
      </span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { splitByKeyword } from '~/utils'

const props = withDefaults(
  defineProps<{ name: string; compactName?: string; preserveTail?: boolean; keyword?: string }>(),
  { preserveTail: true, keyword: '' }
)

const sections = computed(() => {
  const name = props.compactName || props.name
  const parts = splitByKeyword(name, props.keyword)
  if (!props.preserveTail) return [parts]

  const dot = name.lastIndexOf('.')
  const hasExtension = dot > 0 && name.length - dot <= 9
  const base = Array.from(hasExtension ? name.slice(0, dot) : name)
  const keep = Math.min(10, Math.floor(base.length / 3))
  const boundary = base.slice(0, base.length - keep).join('').length
  if (boundary === name.length) return [parts]

  const head: typeof parts = []
  const tail: typeof parts = []
  let position = 0
  for (const part of parts) {
    const end = position + part.text.length
    if (position < boundary) head.push({ ...part, text: part.text.slice(0, boundary - position) })
    if (end > boundary)
      tail.push({ ...part, text: part.text.slice(Math.max(0, boundary - position)) })
    position = end
  }
  return [head, tail]
})
</script>
