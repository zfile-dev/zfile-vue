<template>
  <div :class="alignClass">
    <component :is="tag" class="text-2xl font-bold tracking-tight text-primary">
      {{ title }}
    </component>
    <p v-if="description" class="mt-2 text-sm text-secondary">{{ description }}</p>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    tag?: 'h1' | 'h2'
    align?: 'center' | 'start' | 'responsive'
  }>(),
  {
    description: '',
    tag: 'h2',
    align: 'center',
  }
)

const alignClass = computed(() => {
  if (props.align === 'start') return 'min-w-0 text-left'
  if (props.align === 'responsive') return 'text-center md:text-left'
  return 'text-center'
})
</script>
