<script setup lang="ts">
import { getSlotComponents } from '~/extensions/registry'
import type { ExtensionSlotName } from '~/types/extension'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ name: ExtensionSlotName }>()

const components = computed(() => getSlotComponents(props.name))
</script>

<template>
  <component
    :is="component"
    v-for="(component, index) in components"
    :key="index"
    v-bind="$attrs"
  />
</template>
