<template>
  <Transition name="zf-drop-spotlight">
    <div
      v-if="visible && !dialogVisible"
      class="zf-drop-layer pointer-events-none fixed inset-0 grid place-items-center bg-page/55 backdrop-blur-[3px]"
      data-testid="file-drop-upload-layer"
      role="status"
      aria-live="polite"
    >
      <div class="zf-drop-layer__target" :class="{ 'zf-drop-layer__target--denied': denied }">
        <slot>
          <UploadTrayArt class="zf-drop-layer__art" :denied="denied" />
          <template v-if="denied">
            <p class="zf-drop-layer__title">当前目录没有上传权限</p>
            <p class="zf-drop-layer__hint">松开后不会上传任何文件</p>
          </template>
          <template v-else>
            <p class="zf-drop-layer__title">
              {{ count > 0 ? `松开上传 ${count} 个项目` : '松开鼠标，立即上传' }}
            </p>
            <p v-if="targetPath || message" class="zf-drop-layer__path" :title="targetPath">
              {{ targetPath || message }}
            </p>
            <p class="zf-drop-layer__hint">{{ hint }}</p>
          </template>
        </slot>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import UploadTrayArt from '~/components/file/upload/UploadTrayArt.vue'

withDefaults(
  defineProps<{
    visible?: boolean
    dialogVisible?: boolean
    denied?: boolean
    count?: number
    targetPath?: string
    message?: string
    hint?: string
  }>(),
  {
    visible: false,
    dialogVisible: false,
    denied: false,
    count: 0,
    targetPath: '',
    message: '',
    hint: '支持拖入文件与文件夹',
  }
)
</script>

<style scoped>
.zf-drop-layer {
  z-index: 3000;
}

.zf-drop-layer__target {
  @apply w-[380px] max-w-[calc(100vw_-_48px)] rounded-zf-xl bg-surface px-7 pb-6 pt-7 text-center shadow-xl ring-2 ring-inset ring-zp;
}

.zf-drop-layer__target--denied {
  @apply ring-border-dark;
}

.zf-drop-layer__art {
  @apply mx-auto h-20 w-auto text-zp;
  animation: zf-drop-layer-lift 1.4s ease-in-out infinite;
}

.zf-drop-layer__target--denied .zf-drop-layer__art {
  @apply text-secondary;
  animation: none;
}

.zf-drop-layer__title {
  @apply mb-1.5 mt-[18px] text-lg font-semibold text-primary;
}

.zf-drop-layer__path {
  @apply inline-block max-w-full truncate rounded-zf-md bg-zf-hover px-2.5 py-1.5 font-mono text-[12.5px] text-regular;
}

.zf-drop-layer__hint {
  @apply mt-3 text-xs text-secondary;
}

.zf-drop-spotlight-enter-active,
.zf-drop-spotlight-leave-active {
  transition: opacity 0.16s ease-in-out;
}

.zf-drop-spotlight-enter-active .zf-drop-layer__target {
  transition:
    opacity 0.22s ease-out,
    transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.zf-drop-spotlight-leave-active .zf-drop-layer__target {
  transition:
    opacity 0.15s ease-in,
    transform 0.15s ease-in;
}

.zf-drop-spotlight-enter-from,
.zf-drop-spotlight-leave-to {
  opacity: 0;
}

.zf-drop-spotlight-enter-from .zf-drop-layer__target {
  opacity: 0;
  transform: translateY(8px) scale(0.97);
}

.zf-drop-spotlight-leave-to .zf-drop-layer__target {
  opacity: 0;
  transform: scale(0.98);
}

@keyframes zf-drop-layer-lift {
  50% {
    transform: translateY(-5px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .zf-drop-layer__art {
    animation: none;
  }

  .zf-drop-spotlight-enter-active,
  .zf-drop-spotlight-leave-active,
  .zf-drop-spotlight-enter-active .zf-drop-layer__target,
  .zf-drop-spotlight-leave-active .zf-drop-layer__target {
    transition: none;
  }
}
</style>
