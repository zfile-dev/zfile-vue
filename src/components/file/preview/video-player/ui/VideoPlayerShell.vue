<template>
  <div
    class="zf-video-player"
    :class="[
      `zf-video-player--${layout}`,
      { 'zf-video-player--memory': memoryOpen, 'zf-video-player--page': page },
    ]"
  >
    <Teleport v-if="isDesktop" :to="tools || 'body'" :disabled="!tools">
      <div :class="{ 'zf-video-player__topbar': !page }">
        <span v-if="!page" class="zf-video-player__file-icon">
          <i-material-symbols-smart-display-outline-rounded />
        </span>
        <div v-if="!page" class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-primary" :title="title">{{ title }}</p>
          <p v-if="metaLine" class="mt-0.5 truncate text-xs text-secondary">{{ metaLine }}</p>
        </div>

        <div class="flex shrink-0 items-center gap-1">
          <el-popover
            v-model:visible="externalPopoverVisible"
            placement="bottom-end"
            trigger="click"
            :width="300"
          >
            <template #reference>
              <button
                type="button"
                class="zf-btn-action zf-video-player__action"
                :class="{ 'is-active': externalPopoverVisible }"
                aria-label="用外部播放器打开"
                data-testid="video-open-external"
              >
                <i-material-symbols-open-in-new-rounded />
              </button>
            </template>
            <VideoToolPicker title="外部播放器" :tools="playerTools" @select="onToolSelect" />
          </el-popover>

          <el-popover
            v-if="!page && canDownload"
            v-model:visible="downloadPopoverVisible"
            placement="bottom-end"
            trigger="click"
            :width="300"
          >
            <template #reference>
              <button
                type="button"
                class="zf-btn-action zf-video-player__action"
                :class="{ 'is-active': downloadPopoverVisible }"
                aria-label="下载"
                data-testid="video-download"
              >
                <i-material-symbols-download-rounded />
              </button>
            </template>
            <VideoToolPicker
              title="下载方式"
              :tools="downloadTools"
              tip="迅雷 / Motrix 需要本机已安装对应客户端"
              @select="onToolSelect"
            />
          </el-popover>

          <button
            v-if="sidebarAvailable"
            type="button"
            class="zf-btn-action zf-video-player__action"
            :class="{ 'is-active': sidebarVisible && !memoryOpen }"
            :aria-label="sidebarVisible && !memoryOpen ? '隐藏播放列表' : '显示播放列表'"
            data-testid="video-toggle-playlist"
            @click="togglePlaylist"
          >
            <i-material-symbols-playlist-play-rounded />
          </button>

          <button
            ref="memoryTrigger"
            type="button"
            class="flex h-9 items-center gap-1.5 rounded-zf-md px-2 text-sm text-secondary hover:bg-zf-hover"
            :class="{ 'bg-zp/10 text-zp': memoryOpen }"
            :aria-expanded="memoryOpen"
            @click="memoryOpen ? closeMemory() : openMemory()"
          >
            <i-lucide-sliders-horizontal />记忆设置
          </button>
          <span v-if="!page" class="zf-video-player__divider"></span>

          <button
            v-if="!page"
            type="button"
            class="zf-btn-action zf-video-player__action"
            aria-label="关闭"
            data-testid="video-close"
            @click="emit('close')"
          >
            <i-material-symbols-close-rounded />
          </button>
        </div>
      </div>
    </Teleport>

    <div class="zf-video-player__body">
      <div
        class="zf-video-player__stage"
        :class="{ 'zf-video-player__stage--mobile': !isDesktop }"
        @pointermove="onStageActivity"
        @touchstart.passive="onStageActivity"
        @click="onStageActivity"
      >
        <slot name="stage" />

        <div
          v-if="!isDesktop && (!page || status === 'ready')"
          class="zf-video-player__mobile-topbar"
          :class="{ 'is-hidden': !overlayVisible && status === 'ready' }"
        >
          <button
            v-if="!page"
            type="button"
            class="zf-btn-action zf-video-player__stage-btn"
            aria-label="关闭"
            @click="emit('close')"
          >
            <i-material-symbols-arrow-back-rounded />
          </button>
          <p v-if="!page" class="min-w-0 flex-1 truncate text-sm font-medium">{{ title }}</p>
          <button
            ref="memoryTrigger"
            type="button"
            class="zf-btn-action zf-video-player__stage-btn"
            aria-label="记忆设置"
            :aria-expanded="memoryOpen"
            @click="memoryOpen ? closeMemory() : openMemory()"
          >
            <i-lucide-sliders-horizontal />
          </button>
        </div>

        <div v-if="status === 'loading'" class="zf-video-player__stage-mask">
          <span class="zf-video-player__spinner"></span>
          <p class="zf-video-player__stage-text">正在打开播放器…</p>
        </div>

        <div v-else-if="status === 'error'" class="zf-video-player__stage-mask is-solid">
          <div class="zf-video-player__error-card">
            <span class="zf-video-player__error-icon">
              <i-material-symbols-error-outline-rounded />
            </span>
            <p
              :class="isDesktop ? 'mt-3 text-base' : 'mt-2 text-sm'"
              class="font-semibold text-primary"
            >
              无法播放该视频
            </p>
            <p
              class="mt-1.5 leading-relaxed text-secondary"
              :class="isDesktop ? 'text-sm' : 'text-xs'"
            >
              可能是网络中断，或浏览器不支持该视频格式。
            </p>
            <div
              class="flex flex-wrap items-center justify-center gap-2"
              :class="isDesktop ? 'mt-5' : 'mt-3'"
            >
              <el-button
                type="primary"
                :size="isDesktop ? 'default' : 'small'"
                data-testid="video-retry"
                @click="emit('retry')"
              >
                <i-material-symbols-refresh-rounded class="mr-1" />
                重新加载
              </el-button>
              <el-button :size="isDesktop ? 'default' : 'small'" @click="openExternalPicker">
                用外部播放器打开
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <transition name="zf-video-sidebar">
        <aside
          v-if="isDesktop && (memoryOpen || (sidebarVisible && sidebarAvailable))"
          class="zf-video-player__sidebar"
        >
          <slot v-if="memoryOpen" name="memory" :close="closeMemory" />
          <VideoPlaylistPanel
            v-else
            variant="sidebar"
            :tracks="tracks"
            :current-name="currentName"
            :auto-next="autoNext"
            @select="(track) => emit('select', track)"
            @close="emit('update:sidebarVisible', false)"
            @update:auto-next="(val) => emit('update:autoNext', val)"
          />
        </aside>
      </transition>
    </div>

    <div v-if="!isDesktop && memoryOpen" class="min-h-0 flex-1">
      <slot name="memory" :close="closeMemory" />
    </div>
    <VideoMobileInfo
      v-if="!isDesktop && !memoryOpen"
      :title="title"
      :meta-line="metaLine"
      :tracks="tracks"
      :current-name="currentName"
      :has-prev="hasPrev"
      :has-next="hasNext"
      :can-download="!page && canDownload"
      :auto-next="autoNext"
      @prev="emit('prev')"
      @next="emit('next')"
      @open-external="openExternalPicker"
      @open-download="openDownloadPicker"
      @select="(track) => emit('select', track)"
      @update:auto-next="(val) => emit('update:autoNext', val)"
    />

    <transition name="zf-video-sheet">
      <div
        v-if="activeSheet && !isDesktop"
        class="zf-video-player__sheet-mask"
        @click.self="closeSheet"
      >
        <div class="zf-video-player__sheet">
          <VideoToolPicker
            :title="activeSheet === 'download' ? '下载方式' : '外部播放器'"
            :tools="activeSheet === 'download' ? downloadTools : playerTools"
            closable
            @select="onToolSelect"
            @close="closeSheet"
          />
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import usePreviewPage, { previewActionsKey } from '~/composables/file/usePreviewPage'
const page = usePreviewPage()
const actions = inject(previewActionsKey, null)
const tools = actions?.tools
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { computed, onBeforeUnmount, ref } from 'vue'
import VideoMobileInfo from './VideoMobileInfo.vue'
import VideoPlaylistPanel from './VideoPlaylistPanel.vue'
import VideoToolPicker from './VideoToolPicker.vue'
import { downloadTools, playerTools, type ExternalTool } from '../external-tools'
import type { VideoPlayerLayout, VideoStageStatus, VideoTrack } from './types'

const props = withDefaults(
  defineProps<{
    layout: VideoPlayerLayout
    title: string
    metaLine?: string
    status: VideoStageStatus
    tracks: VideoTrack[]
    currentName: string
    hasPrev?: boolean
    hasNext?: boolean
    canDownload?: boolean
    sidebarVisible?: boolean
    sidebarAvailable?: boolean
    autoNext?: boolean
  }>(),
  {
    metaLine: '',
    hasPrev: false,
    hasNext: false,
    canDownload: true,
    sidebarVisible: true,
    sidebarAvailable: true,
    autoNext: false,
  }
)

const emit = defineEmits<{
  (_e: 'close'): void
  (_e: 'retry'): void
  (_e: 'prev'): void
  (_e: 'next'): void
  (_e: 'select', _track: VideoTrack): void
  (_e: 'tool-select', _tool: ExternalTool): void
  (_e: 'update:sidebarVisible', _value: boolean): void
  (_e: 'update:autoNext', _value: boolean): void
}>()

const isDesktop = computed(() => props.layout === 'desktop')

const memoryOpen = ref(false)
const memoryTrigger = ref<HTMLButtonElement>()
function openMemory() {
  memoryOpen.value = true
}
function closeMemory() {
  memoryOpen.value = false
  nextTick(() => {
    onStageActivity()
    memoryTrigger.value?.focus({ preventScroll: true })
  })
}
function togglePlaylist() {
  if (memoryOpen.value) {
    closeMemory()
    emit('update:sidebarVisible', true)
  } else emit('update:sidebarVisible', !props.sidebarVisible)
}
useModalLayerRegistration(memoryOpen, { source: 'video-memory', onEscape: closeMemory })
useDialogBackClose({ visible: () => memoryOpen.value, close: closeMemory })

const externalPopoverVisible = ref(false)
const downloadPopoverVisible = ref(false)
const activeSheet = ref<'player' | 'download' | null>(null)

const overlayVisible = ref(true)
let overlayTimer: ReturnType<typeof setTimeout> | null = null

function onStageActivity() {
  if (isDesktop.value) return
  overlayVisible.value = true
  if (overlayTimer) clearTimeout(overlayTimer)
  overlayTimer = setTimeout(() => {
    overlayVisible.value = false
  }, 2800)
}

function openExternalPicker() {
  if (isDesktop.value) {
    downloadPopoverVisible.value = false
    externalPopoverVisible.value = true
    return
  }
  activeSheet.value = 'player'
}

function openDownloadPicker() {
  if (!props.canDownload) return
  if (actions) return actions.openDownload()
  if (isDesktop.value) {
    externalPopoverVisible.value = false
    downloadPopoverVisible.value = !downloadPopoverVisible.value
    return
  }
  activeSheet.value = 'download'
}

function closeSheet() {
  activeSheet.value = null
}

useModalLayerRegistration(() => !!activeSheet.value && !isDesktop.value, {
  source: 'video-tool-sheet',
  onEscape: closeSheet,
})

useDialogBackClose({
  visible: () => !!activeSheet.value && !isDesktop.value,
  close: closeSheet,
})

defineExpose({ openExternalPicker, openDownloadPicker, openMemory, togglePlaylist })

function onToolSelect(tool: ExternalTool) {
  externalPopoverVisible.value = false
  downloadPopoverVisible.value = false
  activeSheet.value = null
  emit('tool-select', tool)
}

onBeforeUnmount(() => {
  if (overlayTimer) clearTimeout(overlayTimer)
})
</script>

<style scoped lang="scss">
@use './artplayer-skin.scss';

.zf-video-player {
  @apply relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-surface;
}

.zf-video-player__topbar {
  @apply flex h-14 shrink-0 items-center gap-3 border-b border-border-light bg-surface pl-4 pr-3;
}

.zf-video-player--page .zf-video-player__mobile-topbar {
  @apply justify-end;
}

.zf-video-player__file-icon {
  @apply flex h-9 w-9 shrink-0 items-center justify-center rounded-zf-md bg-zp/10 text-xl text-zp;
}

.zf-video-player__action {
  @apply flex h-9 w-9 items-center justify-center rounded-zf-md text-xl text-secondary transition-colors;

  &:hover {
    @apply bg-zf-hover text-primary;
  }

  &.is-active {
    @apply bg-zp/10 text-zp;
  }
}

.zf-video-player__divider {
  @apply mx-1 h-5 w-px bg-border-light;
}

.zf-video-player__body {
  @apply flex min-h-0 flex-1;
}

.zf-video-player--mobile .zf-video-player__body {
  @apply flex-none shrink-0;
}

.zf-video-player__stage {
  @apply relative min-w-0 flex-1 select-none overflow-hidden;
  background-color: var(--zf-video-stage-bg);
}

.zf-video-player--mobile .zf-video-player__stage {
  @apply aspect-video w-full flex-none;
}

@media (orientation: landscape) and (max-height: 460px) {
  .zf-video-player--mobile:is(.zf-video-player--memory, .zf-video-player--page) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) min(48%, 360px);
    &.zf-video-player--page:not(.zf-video-player--memory) {
      grid-template-columns: minmax(0, 1fr) min(40%, 340px);
    }
    grid-template-rows: minmax(0, 1fr);

    .zf-video-player__body {
      min-width: 0;
    }
    .zf-video-player__stage {
      aspect-ratio: auto;
    }
  }
}

.zf-video-player--page.zf-video-player--mobile .zf-video-player__body {
  max-height: 100%;
}

.zf-video-player__sidebar {
  @apply h-full w-80 shrink-0 overflow-hidden border-l border-border-light;
}

/* 加载状态层必须盖住 ArtPlayer 控件，避免加载失败时仍可操作。 */
.zf-video-player__stage-mask {
  @apply absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center;
  z-index: 90;
  background-color: rgb(10 10 12 / 0.55);
  backdrop-filter: blur(2px);

  &.is-solid {
    background-color: rgb(10 10 12 / 0.82);
    backdrop-filter: blur(6px);
  }
}

.zf-video-player__stage-text {
  @apply text-sm;
  color: rgb(255 255 255 / 0.72);
}

.zf-video-player__spinner {
  @apply zf-spinner h-8 w-8;
  border-color: rgb(255 255 255 / 0.18);
  border-top-color: rgb(var(--zfile-primary-rgb));
}

.zf-video-player__error-card {
  @apply max-h-full w-full max-w-sm overflow-y-auto rounded-zf-lg border border-border-light bg-surface px-6 py-7 shadow-lg;
}

.zf-video-player--mobile .zf-video-player__stage-mask {
  @apply pt-11;
}

.zf-video-player--mobile .zf-video-player__error-card {
  @apply px-4 py-3.5;
}

.zf-video-player--page.zf-video-player--mobile {
  .zf-video-player__stage-mask {
    @apply py-2;
  }

  .zf-video-player__error-icon {
    @apply hidden;
  }
}

.zf-video-player__error-icon {
  @apply inline-flex h-12 w-12 items-center justify-center rounded-full text-2xl;
  background-color: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
}

.zf-video-player--mobile .zf-video-player__error-icon {
  @apply h-9 w-9 text-xl;
}

.zf-video-player__mobile-topbar {
  @apply absolute inset-x-0 top-0 flex items-center gap-2 px-2 pb-6 pt-2 transition-opacity duration-300;
  // 返回按钮需要盖住加载状态层，保证失败时也能退出。
  z-index: 95;
  background-image: linear-gradient(to bottom, rgb(0 0 0 / 0.62), transparent);
  color: rgb(255 255 255 / 0.95);

  &.is-hidden {
    @apply pointer-events-none opacity-0;
  }
}

.zf-video-player__stage-btn {
  @apply flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl transition-colors;
  background-color: rgb(255 255 255 / 0.14);

  &:active {
    background-color: rgb(255 255 255 / 0.26);
  }
}

/* 用 absolute 限制在播放器容器内，嵌入弹窗时不溢出视口。 */
.zf-video-player__sheet-mask {
  @apply absolute inset-0 z-50 flex items-end;
  background-color: rgb(0 0 0 / 0.45);
}

.zf-video-player__sheet {
  @apply w-full rounded-t-zf-lg bg-surface px-4 pt-4 shadow-2xl;
  padding-bottom: calc(1.25rem + env(safe-area-inset-bottom));
}

.zf-video-sheet-enter-active,
.zf-video-sheet-leave-active {
  transition: opacity 0.24s ease;

  .zf-video-player__sheet {
    transition: transform 0.24s ease;
  }
}

.zf-video-sheet-enter-from,
.zf-video-sheet-leave-to {
  opacity: 0;

  .zf-video-player__sheet {
    transform: translateY(100%);
  }
}

.zf-video-sidebar-enter-active,
.zf-video-sidebar-leave-active {
  transition:
    width 0.26s ease,
    opacity 0.2s ease;
}

.zf-video-sidebar-enter-from,
.zf-video-sidebar-leave-to {
  @apply w-0 opacity-0;
}
</style>
