<template>
  <div class="zf-audio-navigation" :class="{ 'zf-audio-navigation--dock': dock }">
    <AudioButton
      v-if="dock || queueOnly || isMobileLayout"
      :ref="setQueueTrigger"
      :size="dock ? 'small' : undefined"
      aria-label="播放列表"
      title="播放列表"
      :aria-expanded="queueOpen"
      aria-controls="zf-audio-queue-panel"
      :data-active="queueOpen"
      data-testid="audio-toggle-queue"
      @click="toggleQueue"
      ><i-mdi-playlist-music class="h-5 w-5"
    /></AudioButton>
    <slot />
    <AudioButton
      v-if="!queueOnly"
      :ref="setAppearanceTrigger"
      class="zf-audio-navigation__appearance"
      :size="dock ? 'small' : undefined"
      aria-label="播放器外观"
      title="播放器外观"
      :aria-expanded="appearanceOpen"
      aria-haspopup="dialog"
      aria-controls="zf-audio-appearance-panel"
      :data-active="appearanceOpen"
      data-testid="audio-toggle-appearance"
      @click="toggleAppearance"
      ><i-mdi-palette-outline class="h-5 w-5"
    /></AudioButton>
    <AudioButton
      v-if="dock"
      class="zf-audio-navigation__expand"
      size="small"
      aria-label="展开播放器"
      title="展开播放器"
      data-testid="audio-expand"
      @click="expand"
      ><i-mdi-chevron-up class="h-6 w-6"
    /></AudioButton>
    <AudioButton
      v-if="!dock && !queueOnly && !page"
      aria-label="收起播放器"
      title="收起播放器"
      data-testid="audio-minimize-header"
      @click="minimize"
      ><i-mdi-minus class="h-5 w-5"
    /></AudioButton>
    <AudioButton
      v-if="!page && !queueOnly"
      class="zf-audio-navigation__close"
      aria-label="关闭播放器"
      title="关闭播放器"
      data-testid="audio-close"
      @click="close"
      ><i-mdi-close class="h-5 w-5"
    /></AudioButton>
  </div>
</template>

<script setup lang="ts">
import usePreviewPage from '~/composables/file/usePreviewPage'
const page = usePreviewPage()
import type { ComponentPublicInstance } from 'vue'
import AudioButton from '~/components/file/preview/audio-player/ui/AudioButton.vue'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'
defineProps<{ dock?: boolean; queueOnly?: boolean }>()
const {
  queueOpen,
  appearanceOpen,
  isMobileLayout,
  queueTriggerRef,
  appearanceTriggerRef,
  toggleQueue,
  toggleAppearance,
  expand,
  minimize,
  close,
} = useAudioPresentation()
let ownQueueTrigger: HTMLButtonElement | null = null
let ownAppearanceTrigger: HTMLButtonElement | null = null
function setQueueTrigger(instance: Element | ComponentPublicInstance | null) {
  if (instance && '$el' in instance) {
    ownQueueTrigger = instance.$el as HTMLButtonElement
    queueTriggerRef.value = ownQueueTrigger
  } else {
    if (queueTriggerRef.value === ownQueueTrigger) queueTriggerRef.value = null
    ownQueueTrigger = null
  }
}
function setAppearanceTrigger(instance: Element | ComponentPublicInstance | null) {
  if (instance && '$el' in instance) {
    ownAppearanceTrigger = instance.$el as HTMLButtonElement
    appearanceTriggerRef.value = ownAppearanceTrigger
  } else {
    if (appearanceTriggerRef.value === ownAppearanceTrigger) appearanceTriggerRef.value = null
    ownAppearanceTrigger = null
  }
}
</script>

<style scoped>
.zf-audio-navigation {
  display: flex;
  align-items: center;
  gap: 4px;
}
.zf-audio-navigation--dock .zf-audio-navigation__expand {
  border: 1px solid color-mix(in srgb, var(--zf-audio-accent) 30%, transparent);
  border-radius: 10px;
  color: var(--zf-audio-accent-text);
  background: var(--zf-audio-selection);
}
@media (min-width: 701px) and (max-width: 1180px) {
  .zf-audio-navigation--dock .zf-audio-navigation__close {
    display: none;
  }
}
@media (max-width: 700px) {
  .zf-audio-navigation {
    gap: 0;
  }
  .zf-audio-navigation--dock .zf-audio-navigation__close {
    display: none;
  }
  .zf-audio-navigation--dock .zf-audio-navigation__appearance {
    order: -1;
  }
}
</style>
