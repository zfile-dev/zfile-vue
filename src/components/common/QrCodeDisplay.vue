<template>
  <div
    class="zf-qr-code-display"
    :class="{ 'zf-qr-code-display--horizontal': layout === 'horizontal' }"
    :style="displayStyle"
  >
    <div
      class="qr-preview-area relative overflow-hidden rounded-zf-lg border bg-surface p-2 shadow-sm transition-[border-color,border-style] duration-300"
      :class="[ready ? 'border-border-light' : 'border-dashed border-border', sizeClass]"
      :style="previewStyle"
    >
      <Transition name="qr-fade" mode="out-in">
        <QrCodePreview
          v-if="ready && currentImg"
          :key="currentType"
          class="h-full w-full"
          :src="currentImg"
          :alt="alt"
          :filename="filename"
        />
        <div
          v-else
          key="placeholder"
          class="flex h-full w-full items-center justify-center text-placeholder"
        >
          <div class="text-center">
            <ZIllustration name="qr-placeholder" compact class="mx-auto" />
            <span class="text-xs">{{ ready ? '' : '待生成' }}</span>
          </div>
        </div>
      </Transition>
    </div>

    <template v-if="showControls && ready && qrCodeData">
      <div class="zf-qr-code-display__controls">
        <div class="zf-qr-code-display__styles">
          <QrTypeSwatch
            v-for="(type, typeIndex) in availableTypes"
            :key="type"
            :src="qrCodeData[type]"
            :active="currentType === type"
            :label="`二维码样式 ${typeIndex + 1}`"
            @click="switchStyle(type)"
          />
        </div>

        <QrCodeBackgroundControl />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import ZIllustration from '~/components/ZIllustration.vue'
import QrCodePreview from '~/components/common/QrCodePreview.vue'
import QrCodeBackgroundControl from '~/components/common/QrCodeBackgroundControl.vue'
import QrTypeSwatch from '~/components/common/QrTypeSwatch.vue'
import useQrCodeStyleSelection from '~/composables/useQrCodeStyleSelection'

const props = withDefaults(
  defineProps<{
    qrCodeData: Record<string, string> | null
    ready: boolean
    alt?: string
    filename?: string
    size?: 'sm' | 'md'
    showControls?: boolean
    previewSize?: number
    layout?: 'vertical' | 'horizontal'
  }>(),
  {
    alt: '',
    filename: 'qrcode.png',
    size: 'md',
    showControls: true,
    previewSize: undefined,
    layout: 'vertical',
  }
)

const { currentType, availableTypes, currentImg, switchStyle } = useQrCodeStyleSelection(
  () => props.qrCodeData
)

const sizeClass = computed(() => {
  if (props.previewSize) return ''
  return props.size === 'sm' ? 'h-40 w-40' : 'h-56 w-56'
})

const previewStyle = computed(() => {
  if (!props.previewSize) return undefined
  return {
    width: `${props.previewSize}px`,
    height: `${props.previewSize}px`,
  }
})

const displayStyle = computed(() => {
  if (!props.previewSize) return undefined
  return {
    '--zf-qr-code-preview-size': `${props.previewSize}px`,
  }
})
</script>

<style scoped>
.zf-qr-code-display {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.zf-qr-code-display__controls {
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  align-items: center;
}

.zf-qr-code-display__styles {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 12px;
}

.zf-qr-code-display--horizontal {
  width: 100%;
  flex-direction: row;
  align-items: flex-start;
  justify-content: center;
  gap: 24px;
}

.zf-qr-code-display--horizontal .zf-qr-code-display__controls {
  min-height: var(--zf-qr-code-preview-size, 0);
  flex: 1;
  align-items: stretch;
}

.zf-qr-code-display--horizontal .zf-qr-code-display__styles {
  min-height: 0;
  flex: 1;
  align-items: center;
  justify-content: flex-start;
  margin-top: 0;
}

.zf-qr-code-display--horizontal .zf-qr-code-display__styles > button {
  width: 56px;
  height: 56px;
}

@media (max-width: 640px) {
  .zf-qr-code-display--horizontal {
    flex-direction: column;
    align-items: center;
  }

  .zf-qr-code-display--horizontal .zf-qr-code-display__controls {
    min-height: 0;
  }

  .zf-qr-code-display--horizontal .zf-qr-code-display__styles {
    justify-content: center;
    margin-top: 12px;
  }
}

.qr-fade-enter-active,
.qr-fade-leave-active {
  transition: opacity 0.2s cubic-bezier(0.25, 1, 0.5, 1);
}

.qr-fade-enter-from,
.qr-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .qr-fade-enter-active,
  .qr-fade-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
