<template>
  <a
    v-if="icp"
    :href="href"
    target="_blank"
    rel="noopener noreferrer"
    class="transition-colors hover:text-regular hover:underline"
    >{{ icp }}</a
  >
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    icp?: string
    icpLink?: string
  }>(),
  { icp: '', icpLink: '' }
)

const href = computed(() => props.icpLink || 'https://beian.miit.gov.cn/')
</script>
