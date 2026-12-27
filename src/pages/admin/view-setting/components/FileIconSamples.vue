<template>
  <div
    class="zf-icon-samples grid grid-cols-2 gap-3"
    :class="{ 'zf-icon-samples--paired': paired }"
    aria-live="polite"
  >
    <div
      v-for="mode in modes"
      :key="mode.label"
      :class="mode.background"
      class="zf-icon-canvas min-w-0 rounded-zf-lg border border-border-light p-3"
    >
      <div class="flex items-center gap-1.5 text-xs font-medium">
        <Moon v-if="mode.dark" class="size-4" /><Sun v-else class="size-4" />{{ mode.label }}预览
        <span v-if="!mode.issue" class="ml-auto font-normal tabular-nums">{{ mode.size }}</span>
      </div>
      <div class="zf-icon-size-samples flex items-center justify-center gap-3">
        <div
          v-if="mode.issue"
          class="zf-icon-issue flex min-w-0 flex-col items-center gap-1.5 text-center text-xs leading-5"
        >
          <ExclamationCircle
            v-if="mode.issue.error"
            class="size-5 shrink-0 text-danger"
            aria-hidden="true"
          />
          <span class="line-clamp-2 text-balance break-keep" :title="mode.issue.error">{{
            mode.issue.message
          }}</span>
        </div>
        <template v-else>
          <div
            v-for="size in [20, 64, 96]"
            :key="size"
            :class="'zf-icon-size-' + size"
            class="zf-icon-size flex flex-col items-center gap-1.5"
          >
            <img
              v-if="mode.url"
              :src="mode.url"
              alt=""
              class="object-contain"
              :width="size"
              :height="size"
            />
            <FileIconImage
              v-else
              :name="target.name"
              :preview="{ rule: target.rule, dark: mode.dark }"
              :style="{ width: size + 'px', height: size + 'px' }"
            />
            <span class="text-xs tabular-nums">{{ size }} px</span>
          </div>
        </template>
      </div>
      <div
        v-if="sample && !mode.issue"
        class="zf-icon-example flex items-center gap-2 pt-2 text-sm"
      >
        <img v-if="mode.url" :src="mode.url" alt="" class="size-5 shrink-0 object-contain" />
        <FileIconImage
          v-else
          :name="target.name"
          :preview="{ rule: target.rule, dark: mode.dark }"
          class="size-5 shrink-0"
        />
        <span class="truncate">{{ sample }}</span>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import FileIconImage from './FileIconImage.vue'
import ExclamationCircle from '~icons/heroicons/exclamation-circle'
import Moon from '~icons/heroicons/moon'
import Sun from '~icons/heroicons/sun'
import type { IconRow } from '../file-icon-catalog'
defineProps<{
  paired?: boolean
  sample?: string
  target: IconRow['target']
  modes: {
    label: string
    background: string
    dark: boolean
    url?: string
    issue?: { error?: string; message: string }
    size: string
  }[]
}>()
</script>
<style scoped>
.zf-icon-samples {
  container-type: inline-size;
}
.zf-icon-canvas {
  background: var(--el-bg-color);
  color: var(--el-text-color-primary);
}
.zf-icon-example {
  border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent);
}

.zf-icon-size-samples {
  min-height: 6.5rem;
}
.zf-icon-issue {
  align-self: center;
}
.zf-icon-size span {
  display: none;
  color: var(--el-text-color-secondary);
}
@container (max-width:530px) {
  .zf-icon-size-96 {
    display: none;
  }
  .zf-icon-size-samples {
    min-height: 4.5rem;
  }
  .zf-icon-canvas {
    @apply p-2;
  }
}
@container icon-detail (min-width:680px) {
  .zf-icon-samples {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 1fr 1fr;
    height: 100%;
    gap: 1rem;
  }
  .zf-icon-canvas {
    @apply flex min-h-0 flex-col p-3;
  }
  .zf-icon-size-samples {
    flex: 1;
    align-items: baseline;
    align-content: center;
    flex-wrap: wrap;
    min-height: 0;
  }
  .zf-icon-size span {
    display: inline;
  }
  .zf-icon-size-96 {
    display: flex;
  }
}
@container icon-detail (min-width:680px) and (max-width:800px) {
  .zf-icon-size-64 {
    display: none;
  }
}
@container icon-detail (min-width:680px) and (max-height:435px) {
  .zf-icon-size span {
    display: none;
  }
  .zf-icon-size-96 {
    display: none;
  }
  .zf-icon-size-64 {
    display: flex;
  }
}
@container icon-detail (max-width:679px) {
  .zf-icon-size-96 {
    display: none;
  }
  .zf-icon-size-samples {
    min-height: 4.25rem;
  }
  .zf-icon-canvas {
    @apply p-2;
  }
}
@container icon-detail (max-width:679px) and (max-height:520px) {
  .zf-icon-canvas {
    @apply flex items-center justify-between gap-1;
  }
  .zf-icon-issue {
    @apply flex-row gap-1;
  }
  .zf-icon-canvas > div:first-child {
    @apply shrink-0 flex-wrap;
  }
  .zf-icon-size-samples {
    min-height: 2.5rem;
  }
  .zf-icon-size-64 {
    @apply size-10;
  }
  .zf-icon-size-64 :deep(img),
  .zf-icon-size-64 :deep(svg) {
    width: 100% !important;
    height: 100% !important;
  }
  .zf-icon-example {
    display: none;
  }
}
@container icon-detail (max-width: 399px) {
  .zf-icon-canvas > div:first-child :deep(svg) {
    display: none;
  }
  .zf-icon-size-samples {
    @apply gap-1;
  }
}
@container icon-detail (max-width: 399px) and (max-height:520px) {
  .zf-icon-size-20 {
    display: none;
  }
  .zf-icon-canvas > div:first-child {
    @apply flex-col items-start gap-0;
  }
}
.zf-icon-samples--paired {
  display: contents;
}
.zf-icon-samples--paired .zf-icon-canvas {
  container: icon-canvas / size;
  @apply flex min-h-0 flex-col items-stretch gap-0 p-2;
}
.zf-icon-samples--paired .zf-icon-size-samples {
  @apply min-h-0 flex-1 flex-nowrap items-center gap-2;
}
@container icon-canvas (max-height: 175px) or (max-width: 214px) {
  .zf-icon-size-96,
  .zf-icon-size span {
    display: none;
  }
  .zf-icon-size-64 {
    display: flex;
  }
}
@container icon-canvas (max-height: 125px) or (max-width: 145px) {
  .zf-icon-example {
    display: none;
  }
}
@container icon-canvas (max-width: 120px) {
  .zf-icon-issue {
    @apply flex-col gap-1;
  }
}
@container icon-canvas (max-height: 86px) or (max-width: 120px) {
  .zf-icon-size-20,
  .zf-icon-canvas > div:first-child :deep(svg) {
    display: none;
  }
  .zf-icon-canvas > div:first-child {
    @apply flex-col items-center gap-0;
  }
  .zf-icon-canvas > div:first-child span {
    @apply mx-auto;
  }
  .zf-icon-size-64 {
    @apply size-10;
  }
  .zf-icon-size-64 :deep(img),
  .zf-icon-size-64 :deep(svg) {
    width: 100% !important;
    height: 100% !important;
  }
}
</style>
