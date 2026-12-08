<template>
  <ZDrawer
    v-model="visible"
    :title="title"
    :show-back="showBack"
    variant="sheet"
    close-on-click-modal
    class="zf-mobile-drawer"
    @back="emit('back')"
  >
    <div class="grid gap-2.5">
      <slot />
    </div>
  </ZDrawer>
</template>

<script setup lang="ts">
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'

defineProps<{
  title?: string
  showBack?: boolean
}>()
const emit = defineEmits<{ back: [] }>()

const visible = defineModel<boolean>({ default: false })
</script>
