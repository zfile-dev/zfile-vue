<template>
  <div
    class="zf-audio-player"
    :class="{
      'zf-audio-player--theme-css': !themeMotionSupported,
      'zf-audio-player--page': standalone,
    }"
    :style="variables"
    :data-closing="closing"
    :data-expanded="expanded"
  >
    <Transition name="zf-audio-presentation" appear @after-enter="focusSurface">
      <section
        v-if="expanded"
        key="full"
        ref="surfaceRef"
        class="zf-audio-player__full"
        :role="standalone ? 'region' : 'dialog'"
        :aria-modal="standalone ? undefined : true"
        aria-label="音乐播放器"
        tabindex="-1"
        data-testid="audio-expanded"
        @keydown.tab="trapFocus"
      >
        <header class="zf-audio-player__header">
          <div class="zf-audio-player__breadcrumb">
            <AudioButton
              v-if="!standalone && !isMobileLayout"
              aria-label="收起播放器"
              title="收起播放器"
              data-testid="audio-minimize"
              @click="minimize"
              ><i-mdi-chevron-down class="h-6 w-6"
            /></AudioButton>
            <template v-if="!standalone">
              <span class="zf-audio-player__brand">ZFile</span>
              <span class="zf-audio-player__separator" />
            </template>
            <div class="zf-audio-player__path">
              <span class="zf-audio-player__path-label">音乐 / </span>
              <strong
                v-if="standalone"
                class="truncate font-medium"
                :title="store.currentTrack?.name"
                >{{ store.currentTrack?.name }}</strong
              >
              <strong v-else class="truncate font-medium" :title="playlistName">{{
                playlistName
              }}</strong>
              <span class="zf-audio-player__track-count">
                {{ String(store.currentIndex + 1).padStart(2, '0') }} / {{ store.trackCount }}
              </span>
            </div>
          </div>
          <AudioNavigation />
          <Transition name="zf-audio-popover"
            ><div
              v-if="appearanceOpen"
              id="zf-audio-appearance-panel"
              ref="appearancePanelRef"
              class="zf-audio-player__appearance zf-audio-player__appearance--full"
            >
              <AudioAppearance /></div
          ></Transition>
        </header>
        <div
          class="zf-audio-player__workspace"
          :class="{ 'zf-audio-player__workspace--centered': hasNoLyrics }"
        >
          <section
            class="zf-audio-player__art flex min-h-0 min-w-0 flex-col items-center justify-center"
            aria-label="专辑唱片与歌曲信息"
          >
            <AudioRecord
              :record-style="recordStyle"
              :cover="store.currentMetadata?.coverBlobUrl"
              :title="title"
              :playing="store.isPlaying"
            />
            <div class="zf-audio-player__identity w-full min-w-0 shrink-0">
              <h1 :title="title">{{ title }}</h1>
              <p v-if="store.currentMetadata?.artist || store.currentMetadata?.album">
                <span v-if="store.currentMetadata?.artist">{{ store.currentMetadata.artist }}</span>
                <span v-if="store.currentMetadata?.album" class="zf-audio-player__album-name">
                  {{ store.currentMetadata.album }}
                </span>
              </p>
              <div v-if="qualityBadges.length" class="zf-audio-player__quality">
                <span
                  v-for="(badge, index) in qualityBadges"
                  :key="badge"
                  class="zf-audio-player__quality-chip"
                  :class="{ 'zf-audio-player__quality-chip--muted': index > 0 }"
                  >{{ badge }}</span
                >
              </div>
              <div v-if="hasNoLyrics" class="zf-audio-player__lyrics-status" role="status">
                <ZIllustration name="lyrics" compact />
                <span>暂无歌词</span>
              </div>
            </div>
          </section>
          <div v-if="!hasNoLyrics" class="zf-audio-player__reading flex min-h-0 min-w-0 flex-col">
            <AudioLyrics />
          </div>
        </div>
        <footer class="zf-audio-player__footer">
          <AudioProgress />
          <div class="zf-audio-player__footer-grid">
            <div class="zf-audio-player__mini flex min-w-0 items-center gap-4">
              <div class="zf-audio-player__mini-cover">
                <AudioCover :url="store.currentMetadata?.coverBlobUrl" :alt="title" />
              </div>
              <div class="min-w-0">
                <h2 :title="title">{{ title }}</h2>
                <p v-if="store.currentMetadata?.artist">{{ store.currentMetadata.artist }}</p>
              </div>
            </div>
            <AudioTransport variant="full" />
            <div class="zf-audio-player__footer-tools flex items-center justify-end gap-3">
              <span v-if="store.duration > 0" class="zf-audio-player__clock" aria-live="off">
                <b>{{ store.formattedCurrentTime }}</b> / {{ store.formattedDuration }}
              </span>
              <div v-if="!isMobileLayout" class="zf-audio-player__queue-anchor relative shrink-0">
                <AudioNavigation queue-only />
                <Transition name="zf-audio-popover">
                  <div
                    v-if="queueOpen"
                    id="zf-audio-queue-panel"
                    ref="queuePanelRef"
                    class="zf-audio-player__dropdown"
                  >
                    <AudioQueue />
                  </div>
                </Transition>
              </div>
              <AudioUtilities />
            </div>
          </div>
        </footer>
      </section>
      <section
        v-else
        key="dock"
        ref="dockRef"
        class="zf-audio-player__dock"
        aria-label="音乐播放器"
        tabindex="-1"
        data-testid="audio-floating-bar"
      >
        <div class="zf-audio-player__dock-grid">
          <button
            type="button"
            class="zf-audio-player__now-playing"
            aria-label="查看当前歌曲与歌词"
            @click="expand"
          >
            <div class="zf-audio-player__dock-cover">
              <AudioCover :url="store.currentMetadata?.coverBlobUrl" :alt="title" />
            </div>
            <div class="zf-audio-player__dock-copy">
              <div class="zf-audio-player__dock-title">
                <strong :title="title">{{ title }}</strong>
                <span v-if="store.currentMetadata?.artist">{{ store.currentMetadata.artist }}</span>
              </div>
              <AudioDockLyrics />
            </div>
          </button>
          <div class="zf-audio-player__dock-controls">
            <AudioTransport variant="dock" />
            <div class="zf-audio-player__dock-progress"><AudioProgress compact /></div>
          </div>
          <div class="zf-audio-player__dock-actions flex min-w-0 items-center justify-end">
            <span
              v-if="store.duration > 0"
              class="zf-audio-player__clock zf-audio-player__clock--dock"
              aria-live="off"
            >
              <b>{{ store.formattedCurrentTime }}</b> / {{ store.formattedDuration }}
            </span>
            <AudioNavigation dock><AudioUtilities /></AudioNavigation>
          </div>
        </div>
        <div class="zf-audio-player__mobile-progress" aria-hidden="true">
          <span :style="{ transform: `scaleX(${store.progressPercent / 100})` }" />
        </div>
        <Transition name="zf-audio-popover"
          ><div
            v-if="queueOpen"
            id="zf-audio-queue-panel"
            ref="queuePanelRef"
            class="zf-audio-player__dropdown"
          >
            <AudioQueue /></div
        ></Transition>
        <Transition name="zf-audio-popover"
          ><div
            v-if="appearanceOpen"
            id="zf-audio-appearance-panel"
            ref="appearancePanelRef"
            class="zf-audio-player__appearance zf-audio-player__appearance--dock"
          >
            <AudioAppearance /></div
        ></Transition>
      </section>
    </Transition>
    <ZDrawer
      v-if="isMobileLayout && expanded"
      v-model="queueOpen"
      variant="sheet"
      layout="flush"
      size="76dvh"
      :show-header="false"
      :teleported="false"
      :lock-scroll="false"
      :z-index="1600"
      :close-on-click-modal="true"
      :style="drawerStyle"
      modal-class="pointer-events-auto"
      @closed="focusQueueTrigger"
    >
      <div
        id="zf-audio-queue-panel"
        class="zf-audio-player__drawer-queue pointer-events-auto h-full"
      >
        <AudioQueue />
      </div>
    </ZDrawer>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { onClickOutside, useScrollLock } from '@vueuse/core'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import AudioAppearance from '~/components/file/preview/audio-player/ui/AudioAppearance.vue'
import AudioButton from '~/components/file/preview/audio-player/ui/AudioButton.vue'
import AudioCover from '~/components/file/preview/audio-player/ui/AudioCover.vue'
import AudioDockLyrics from '~/components/file/preview/audio-player/ui/AudioDockLyrics.vue'
import AudioLyrics from '~/components/file/preview/audio-player/ui/AudioLyrics.vue'
import ZIllustration from '~/components/ZIllustration.vue'
import AudioNavigation from '~/components/file/preview/audio-player/ui/AudioNavigation.vue'
import AudioProgress from '~/components/file/preview/audio-player/ui/AudioProgress.vue'
import AudioQueue from '~/components/file/preview/audio-player/ui/AudioQueue.vue'
import AudioRecord from '~/components/file/preview/audio-player/ui/AudioRecord.vue'
import AudioTransport from '~/components/file/preview/audio-player/ui/AudioTransport.vue'
import AudioUtilities from '~/components/file/preview/audio-player/ui/AudioUtilities.vue'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'

const {
  store,
  standalone,
  title,
  playlistName,
  recordStyle,
  variables,
  expanded,
  isMobileLayout,
  closing,
  queueOpen,
  appearanceOpen,
  surfaceRef,
  dockRef,
  lyricsRef,
  lyricsFocusRequested,
  queueTriggerRef,
  appearanceTriggerRef,
  expand,
  minimize,
  themeMotionSupported,
} = useAudioPresentation()
const appearancePanelRef = ref<HTMLElement | null>(null)
const queuePanelRef = ref<HTMLElement | null>(null)
const scrollLocked = useScrollLock(document.body)
watch(
  expanded,
  (value) => {
    scrollLocked.value = value && !standalone
  },
  { immediate: true }
)
const hasNoLyrics = computed(
  () => !store.isLyricsLoading && (!store.currentLyrics || store.currentLyrics.lines.length === 0)
)
const qualityBadges = computed(() => {
  const meta = store.currentMetadata
  if (!meta) return []
  const badges: string[] = []
  if (meta.codec) badges.push(meta.codec)
  const specs: string[] = []
  if (meta.bitsPerSample) specs.push(`${meta.bitsPerSample}bit`)
  if (meta.sampleRate) {
    const khz = meta.sampleRate / 1000
    specs.push(`${Number.isInteger(khz) ? khz : Number(khz.toFixed(1))}kHz`)
  } else if (meta.bitrate) {
    specs.push(`${Math.round(meta.bitrate / 1000)}kbps`)
  }
  if (specs.length) badges.push(specs.join(' · '))
  return badges
})
const drawerStyle = computed(() => ({
  ...variables.value,
  '--el-bg-color': 'var(--zf-audio-surface)',
  '--el-border-radius-base': '18px',
}))
onClickOutside(
  appearancePanelRef,
  () => {
    appearanceOpen.value = false
  },
  { ignore: [appearanceTriggerRef] }
)
onClickOutside(
  queuePanelRef,
  () => {
    if (!isMobileLayout.value || !expanded.value) queueOpen.value = false
  },
  { ignore: [queueTriggerRef] }
)
watch(appearanceOpen, (value) => {
  if (value)
    void nextTick(() =>
      appearancePanelRef.value
        ?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
        ?.focus({ preventScroll: true })
    )
})
function focusSurface() {
  if (expanded.value && lyricsFocusRequested.value) {
    lyricsRef.value?.focus({ preventScroll: true })
    lyricsFocusRequested.value = false
  } else if (expanded.value) surfaceRef.value?.focus({ preventScroll: true })
  else dockRef.value?.focus({ preventScroll: true })
}
function focusQueueTrigger() {
  queueTriggerRef.value?.focus({ preventScroll: true })
}
function trapFocus(event: KeyboardEvent) {
  const surface = surfaceRef.value
  if (standalone || !surface) return
  const targets = Array.from(
    surface.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]'
    )
  ).filter((element) => element.getClientRects().length > 0)
  const first = targets[0]
  const last = targets[targets.length - 1]
  if (!first || !last) {
    event.preventDefault()
    return
  }
  if (event.shiftKey && (document.activeElement === first || document.activeElement === surface)) {
    event.preventDefault()
    last.focus()
  } else if (
    !event.shiftKey &&
    (document.activeElement === last || document.activeElement === surface)
  ) {
    event.preventDefault()
    first.focus()
  }
}
onMounted(focusSurface)
</script>

<style lang="scss">
@use './audio-surface.scss';
</style>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .zf-audio-player__art {
    animation: zf-audio-stage-enter 650ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .zf-audio-player__reading {
    animation: zf-audio-stage-enter 650ms 100ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .zf-audio-player__footer {
    animation: zf-audio-stage-enter 500ms 160ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }
}
@keyframes zf-audio-stage-enter {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
