<template>
  <el-skeleton class="h-full" animated aria-busy="true" aria-label="视频播放器加载中">
    <template #template>
      <div class="video-player-skeleton" :class="{ 'is-mobile': isMobile }">
        <header v-if="!isMobile" class="video-player-skeleton__topbar">
          <el-skeleton-item variant="circle" class="h-9 w-9 shrink-0" />
          <div class="min-w-0 flex-1 space-y-2">
            <el-skeleton-item variant="text" class="block w-2/5" />
            <el-skeleton-item variant="text" class="block w-1/4" />
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <el-skeleton-item
              v-for="index in 3"
              :key="`topbar-action-${index}`"
              variant="circle"
              class="h-8 w-8"
            />
            <button
              type="button"
              class="zf-icon-btn zf-icon-btn--md"
              aria-label="关闭"
              @click="visible = false"
            >
              <i-material-symbols-close-rounded />
            </button>
          </div>
        </header>

        <div class="video-player-skeleton__body">
          <div class="video-player-skeleton__stage">
            <div v-if="isMobile" class="video-player-skeleton__mobile-topbar">
              <button
                type="button"
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-zf-sm text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/50"
                aria-label="关闭"
                @click="visible = false"
              >
                <i-material-symbols-arrow-back-rounded />
              </button>
              <el-skeleton-item variant="text" class="block w-1/2" />
            </div>

            <el-skeleton-item variant="circle" class="video-player-skeleton__play" />

            <div class="video-player-skeleton__controls">
              <el-skeleton-item variant="text" class="mb-3 block h-1 w-full" />
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <el-skeleton-item
                    v-for="index in 3"
                    :key="`control-left-${index}`"
                    variant="circle"
                    class="h-6 w-6"
                  />
                </div>
                <div class="flex items-center gap-2">
                  <el-skeleton-item
                    v-for="index in 2"
                    :key="`control-right-${index}`"
                    variant="circle"
                    class="h-6 w-6"
                  />
                </div>
              </div>
            </div>
          </div>

          <aside v-if="!isMobile && showDesktopSidebar" class="video-player-skeleton__sidebar">
            <div class="video-player-skeleton__playlist-head">
              <div class="min-w-0 flex-1 space-y-2">
                <el-skeleton-item variant="text" class="block w-2/5" />
                <el-skeleton-item variant="text" class="block w-1/4" />
              </div>
              <el-skeleton-item variant="circle" class="h-8 w-8" />
            </div>
            <div class="min-h-0 flex-1 space-y-2 p-2">
              <div
                v-for="index in 7"
                :key="`playlist-row-${index}`"
                class="video-player-skeleton__playlist-row"
              >
                <el-skeleton-item variant="circle" class="h-5 w-5 shrink-0" />
                <el-skeleton-item variant="text" class="block" :class="rowWidthClass[index % 3]" />
              </div>
            </div>
            <div class="video-player-skeleton__playlist-foot">
              <div class="min-w-0 flex-1 space-y-2">
                <el-skeleton-item variant="text" class="block w-1/3" />
                <el-skeleton-item variant="text" class="block w-3/5" />
              </div>
              <el-skeleton-item variant="button" class="h-5 w-9 rounded-full" />
            </div>
          </aside>
        </div>

        <div v-if="isMobile" class="video-player-skeleton__mobile-info">
          <section class="px-4 pb-3 pt-3.5">
            <el-skeleton-item variant="text" class="block w-3/5" />
            <el-skeleton-item variant="text" class="mt-2 block w-1/3" />
          </section>

          <section class="video-player-skeleton__mobile-actions">
            <div v-for="index in 4" :key="`mobile-action-${index}`" class="flex-1 space-y-2">
              <el-skeleton-item variant="circle" class="mx-auto h-6 w-6" />
              <el-skeleton-item variant="text" class="mx-auto block w-3/5" />
            </div>
          </section>

          <section class="video-player-skeleton__mobile-setting">
            <div class="min-w-0 flex-1 space-y-2">
              <el-skeleton-item variant="text" class="block w-1/4" />
              <el-skeleton-item variant="text" class="block w-3/5" />
            </div>
            <el-skeleton-item variant="button" class="h-5 w-9 rounded-full" />
          </section>

          <section class="px-4 pb-6 pt-4">
            <div class="mb-3 flex items-center justify-between">
              <div class="w-1/3 space-y-2">
                <el-skeleton-item variant="text" class="block w-1/2" />
                <el-skeleton-item variant="text" class="block w-3/4" />
              </div>
              <el-skeleton-item variant="circle" class="h-8 w-8" />
            </div>
            <div class="flex gap-2 overflow-hidden">
              <el-skeleton-item
                v-for="index in 3"
                :key="`mobile-track-${index}`"
                variant="rect"
                class="h-20 w-28 shrink-0 rounded-zf-md"
              />
            </div>
          </section>
        </div>
      </div>
    </template>
  </el-skeleton>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStorage } from '@vueuse/core'
import useVideoPlayerDialog from '~/composables/file/useVideoPlayerDialog'
import { currentPageHeight, isMobile } from '~/utils'

const { visible } = useVideoPlayerDialog()
const sidebarVisible = useStorage<boolean>('zfile-video-sidebar-visible', true)
const showDesktopSidebar = computed(() => sidebarVisible.value && currentPageHeight.value >= 520)
const rowWidthClass = ['w-3/4', 'w-2/3', 'w-4/5']
</script>

<style scoped>
.video-player-skeleton {
  @apply flex h-full min-h-0 w-full flex-col overflow-hidden bg-surface;
}

.video-player-skeleton__topbar {
  @apply flex h-14 shrink-0 items-center gap-3 border-b border-border-light bg-surface pl-4 pr-3;
}

.video-player-skeleton__body {
  @apply flex min-h-0 flex-1;
}

.video-player-skeleton.is-mobile .video-player-skeleton__body {
  @apply flex-none shrink-0;
}

.video-player-skeleton__stage {
  --el-skeleton-color: rgb(255 255 255 / 0.08);
  --el-skeleton-to-color: rgb(255 255 255 / 0.16);

  @apply relative min-w-0 flex-1 overflow-hidden;
  background-color: var(--zf-video-stage-bg);
}

.video-player-skeleton.is-mobile .video-player-skeleton__stage {
  @apply aspect-video w-full flex-none;
}

.video-player-skeleton__mobile-topbar {
  @apply absolute inset-x-0 top-0 z-10 flex items-center gap-2 px-2 pb-6 pt-2;
  background-image: linear-gradient(to bottom, rgb(0 0 0 / 0.62), transparent);
}

.video-player-skeleton__play {
  @apply absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2;
}

.video-player-skeleton__controls {
  @apply absolute inset-x-4 bottom-4;
}

.video-player-skeleton__sidebar {
  @apply flex h-full w-80 shrink-0 flex-col overflow-hidden border-l border-border-light bg-surface;
}

.video-player-skeleton__playlist-head {
  @apply flex shrink-0 items-center justify-between gap-2 border-b border-border-light px-4 py-3;
}

.video-player-skeleton__playlist-row {
  @apply flex items-center gap-3 rounded-zf-md px-2.5 py-2.5;
}

.video-player-skeleton__playlist-foot {
  @apply flex shrink-0 items-center justify-between gap-3 border-t border-border-light px-4 py-3;
}

.video-player-skeleton__mobile-info {
  @apply min-h-0 flex-1 overflow-hidden bg-surface;
}

.video-player-skeleton__mobile-actions {
  @apply mx-4 flex items-stretch rounded-zf-md border border-border-light bg-zf-tile px-2 py-2.5;
}

.video-player-skeleton__mobile-setting {
  @apply mx-4 mt-3 flex items-center justify-between gap-3 rounded-zf-md border border-border-light bg-zf-tile px-3 py-2.5;
}
</style>
