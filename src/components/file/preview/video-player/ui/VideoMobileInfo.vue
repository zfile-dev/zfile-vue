<template>
  <div class="zf-video-info zf-scrollbar">
    <section class="px-4 pb-3" :class="{ 'pt-3.5': !page }">
      <div v-if="!page" class="flex items-start gap-2">
        <h2
          class="min-w-0 flex-1 text-base font-semibold leading-snug text-primary"
          :class="titleExpanded ? '' : 'truncate'"
        >
          {{ title }}
        </h2>
        <button
          type="button"
          class="zf-video-info__toggle"
          :aria-label="titleExpanded ? '收起标题' : '展开标题'"
          @click="titleExpanded = !titleExpanded"
        >
          <i-material-symbols-expand-more-rounded
            class="transition-transform duration-300"
            :class="{ 'rotate-180': titleExpanded }"
          />
        </button>
      </div>
      <div class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <span v-if="metaLine && !page" class="text-xs text-secondary">{{ metaLine }}</span>
        <span v-if="currentTrack?.hasSubtitle" class="zf-video-info__tag">字幕</span>
        <span
          v-if="currentTrack?.hasDanmuku"
          class="zf-video-info__tag zf-video-info__tag--danmaku"
        >
          弹幕
        </span>
      </div>
    </section>

    <section class="zf-video-info__actions">
      <button
        type="button"
        class="zf-video-info__cell"
        :disabled="!hasPrev"
        data-testid="video-prev"
        @click="emit('prev')"
      >
        <i-material-symbols-skip-previous-rounded class="text-2xl" />
        <span>上一集</span>
      </button>
      <button
        type="button"
        class="zf-video-info__cell"
        :disabled="!hasNext"
        data-testid="video-next"
        @click="emit('next')"
      >
        <i-material-symbols-skip-next-rounded class="text-2xl" />
        <span>下一集</span>
      </button>
      <button type="button" class="zf-video-info__cell" @click="emit('open-external')">
        <i-material-symbols-open-in-new-rounded class="text-2xl" />
        <span>外部播放</span>
      </button>
      <button
        v-if="canDownload"
        type="button"
        class="zf-video-info__cell"
        @click="emit('open-download')"
      >
        <i-material-symbols-download-rounded class="text-2xl" />
        <span>下载</span>
      </button>
    </section>

    <section class="zf-video-info__setting">
      <p class="min-w-0 text-sm text-regular">自动连播</p>
      <el-switch
        :model-value="autoNext"
        size="small"
        @update:model-value="(val: boolean | string | number) => emit('update:autoNext', !!val)"
      />
    </section>

    <section class="px-4 pb-6 pt-1">
      <VideoPlaylistPanel
        variant="mobile"
        :tracks="tracks"
        :current-name="currentName"
        @select="(track) => emit('select', track)"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import VideoPlaylistPanel from './VideoPlaylistPanel.vue'
import type { VideoTrack } from './types'

import usePreviewPage from '~/composables/file/usePreviewPage'
const page = usePreviewPage()
const props = withDefaults(
  defineProps<{
    title: string
    metaLine?: string
    tracks: VideoTrack[]
    currentName: string
    hasPrev?: boolean
    hasNext?: boolean
    canDownload?: boolean
    autoNext?: boolean
  }>(),
  {
    metaLine: '',
    hasPrev: false,
    hasNext: false,
    canDownload: true,
    autoNext: false,
  }
)

const emit = defineEmits<{
  (_e: 'prev'): void
  (_e: 'next'): void
  (_e: 'open-external'): void
  (_e: 'open-download'): void
  (_e: 'select', _track: VideoTrack): void
  (_e: 'update:autoNext', _value: boolean): void
}>()

const titleExpanded = ref(false)

const currentTrack = computed(
  () => props.tracks.find((item) => item.name === props.currentName) || null
)
</script>

<style scoped lang="scss">
.zf-video-info {
  @apply min-h-0 flex-1 overflow-y-auto bg-surface;
}

.zf-video-info__toggle {
  @apply flex h-7 w-7 items-center justify-center rounded-zf-md text-lg text-secondary transition-colors;

  &:active {
    @apply bg-zf-hover text-primary;
  }
}

.zf-video-info__tag {
  @apply rounded-zf-sm bg-zp/10 px-1.5 py-0.5 text-xs leading-4 text-zp;
}

.zf-video-info__tag--danmaku {
  background-color: var(--el-color-success-light-9);
  color: var(--el-color-success);
}

.zf-video-info__actions {
  @apply mx-4 flex items-stretch overflow-hidden rounded-zf-md border border-border-light bg-zf-tile;
}

.zf-video-info__cell {
  @apply flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-xs text-regular transition-colors;

  & + & {
    @apply border-l border-border-light;
  }

  &:active:not(:disabled) {
    @apply bg-zf-hover;
  }

  &:disabled {
    @apply text-placeholder opacity-60;
  }
}

.zf-video-info__setting {
  @apply mx-4 flex items-center justify-between gap-3 py-3;
}
</style>
