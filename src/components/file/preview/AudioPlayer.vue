<template>
  <teleport to="body" :disabled="!!page">
    <div
      v-if="store.hasPlaylist"
      ref="audioPlayerRootRef"
      class="audio-player-root outline-none focus:outline-none"
      :class="page ? 'relative h-full' : 'fixed inset-0'"
      tabindex="-1"
      @pointerdown="onRootPointerDown"
    >
      <AudioCore v-if="!closing" ref="audioCoreRef" />
      <Transition
        name="zf-audio-close"
        :duration="
          presentation.reducedMotion.value === 'reduce'
            ? 0
            : { enter: 160, leave: presentation.expanded.value ? 280 : 220 }
        "
        @before-leave="beginClose"
        @after-leave="finishClose"
      >
        <AudioSurface v-if="!closing" />
      </Transition>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onBeforeUnmount, ref, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { useRoute } from 'vue-router'

import AudioCore from '~/components/file/preview/audio-player/AudioCore.vue'
import { provideAudioPresentation } from '~/composables/audio/useAudioPresentation'
const AudioSurface = defineAsyncComponent(
  () => import('~/components/file/preview/audio-player/ui/AudioSurface.vue')
)
import useAudioPlayerHotkeys from '~/components/file/preview/audio-player/useAudioPlayerHotkeys'
import useAudioPlayerStore, { type AudioTrack } from '~/stores/audio-player'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import { needsUrl } from '~/composables/file/deferredUrls'
import { getFileNameIgnoreExt } from '~/utils/models/file'
import useUiLayoutStore from '~/stores/ui-layout'

import usePreviewPage from '~/composables/file/usePreviewPage'
const page = usePreviewPage()
const toast = useToast()

const store = useAudioPlayerStore()
const fileDataStore = useFileDataStore()
const uiLayout = useUiLayoutStore()
const route = useRoute()

const audioCoreRef = ref<InstanceType<typeof AudioCore> | null>(null)
const audioPlayerRootRef = ref<HTMLElement | null>(null)

const currentPath = ref('')
const closing = ref(false)
const closingSessions = new WeakMap<Element, number>()
let presentationSession = 0
const presentation = provideAudioPresentation({
  standalone: !!page,
  playlistPath: currentPath,
  closing,
  play: handlePlay,
  togglePlay: handleTogglePlay,
  seek: handleSeek,
  close: handleClose,
})
let lastNoticeTs = 0

const SEEK_STEP_SECONDS = 5
const VOLUME_STEP = 0.05

type AudioSourceItem = {
  name?: string
  url?: string
  path?: string
  fullPath?: string
}

const getCurrentClickName = () => {
  const row = fileDataStore.currentClickRow
  if (typeof row === 'object' && row && 'name' in row) {
    const name = (row as { name?: unknown }).name
    return typeof name === 'string' ? name : undefined
  }
  return undefined
}

function buildTrackKey(item: AudioSourceItem, name: string): string {
  if (item.fullPath) return item.fullPath
  if (item.path) return `${item.path.replace(/\/+$/, '')}/${name}`
  return name
}

function buildPlaylist(list: FileListItem[]): AudioTrack[] {
  const lyrics = new Map<string, FileListItem>()
  for (const file of fileDataStore.fileListSource) {
    if (file.name.endsWith('.lrc') && !lyrics.has(file.name)) lyrics.set(file.name, file)
  }
  return list
    .filter((item) => item && (item.url || needsUrl(item)))
    .map((item, index) => {
      const name = item.name || `未命名音频-${index + 1}`
      return {
        key: buildTrackKey(item, name),
        name,
        url: item.url || '',
        source: item,
        lyricsFile: lyrics.get(getFileNameIgnoreExt(name) + '.lrc'),
      }
    })
}

function getTargetIndex(tracks: AudioTrack[]): number {
  const currentName = getCurrentClickName()
  if (!currentName) return 0
  const index = tracks.findIndex((item) => item.name === currentName)
  return index === -1 ? 0 : index
}

function isSameTrackList(left: AudioTrack[], right: AudioTrack[]): boolean {
  if (left.length !== right.length) return false
  for (let i = 0; i < left.length; i++) {
    if (left[i].key !== right[i].key || left[i].name !== right[i].name) return false
  }
  return true
}

async function applyPlaylist(rawList: FileListItem[]) {
  const tracks = buildPlaylist(rawList)
  if (tracks.length === 0) {
    store.clearPlaylist()
    return
  }

  const nextPath = String(route.params.fullpath || '')
  const pathChanged = currentPath.value !== nextPath
  const listChanged = !isSameTrackList(store.playlist, tracks)
  const targetIndex = getTargetIndex(tracks)

  currentPath.value = nextPath
  presentationSession += 1
  closing.value = false

  if (pathChanged || listChanged) {
    store.setPlaylist(tracks, targetIndex)
    return
  }

  store.refreshTrackUrls(tracks)
  if (store.currentIndex !== targetIndex) {
    store.playTrackAt(targetIndex)
  }
}

watch(
  () => fileDataStore.audioArray,
  async (newVal) => {
    await applyPlaylist(newVal)
  }
)

watch(
  () => getCurrentClickName(),
  (currentName, oldName) => {
    if (!currentName || currentName === oldName || !store.hasPlaylist) return
    presentationSession += 1
    closing.value = false
    const index = store.playlist.findIndex((item) => item.name === currentName)
    if (index !== -1 && index !== store.currentIndex) {
      store.playTrackAt(index)
    }
  }
)

function handlePlay() {
  void audioCoreRef.value?.play()
}

function handleTogglePlay() {
  void audioCoreRef.value?.togglePlay()
}

function handleSeek(time: number) {
  audioCoreRef.value?.seek(time)
}

function handleClose() {
  if (page) return page.backToDirectory()
  if (closing.value) return
  presentationSession += 1
  audioCoreRef.value?.pause()
  closing.value = true
}

function beginClose(element: Element) {
  closingSessions.set(element, presentationSession)
  if (element instanceof HTMLElement) element.inert = true
}

function finishClose(element: Element) {
  if (!closing.value || closingSessions.get(element) !== presentationSession) return
  store.clearPlaylist()
  closing.value = false
}

function seekBy(deltaSeconds: number) {
  if (store.duration <= 0) return
  const nextTime = Math.max(0, Math.min(store.duration, store.currentTime + deltaSeconds))
  handleSeek(nextTime)
}

function adjustVolumeBy(delta: number) {
  store.setVolume(store.volume + delta)
}

useAudioPlayerHotkeys({
  enabled: () => store.hasPlaylist && !closing.value && !presentation.isMobileLayout.value,
  scope: audioPlayerRootRef,
  requireScopeFocus: true,
  onTogglePlay: handleTogglePlay,
  onSeekBackward: () => seekBy(-SEEK_STEP_SECONDS),
  onSeekForward: () => seekBy(SEEK_STEP_SECONDS),
  onPlayPrev: () => store.playPrev(),
  onPlayNext: () => store.playNext(),
  onVolumeDown: () => adjustVolumeBy(-VOLUME_STEP),
  onVolumeUp: () => adjustVolumeBy(VOLUME_STEP),
  onToggleMute: () => store.toggleMute(),
  onClose: presentation.escape,
  onToggleLyrics: () => {
    const lyrics = store.currentLyrics
    if (!lyrics || lyrics.lines.length === 0) return
    presentation.showLyrics()
  },
  onTogglePlaylist: presentation.toggleQueue,
})

const FOCUSABLE_SELECTOR = [
  'button',
  'a[href]',
  'input',
  'select',
  'textarea',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(', ')

function onRootPointerDown(event: PointerEvent) {
  if (presentation.isMobileLayout.value) return
  const target = event.target
  if (!(target instanceof HTMLElement)) return
  if (target.closest(FOCUSABLE_SELECTOR)) return
  const targetSurface = presentation.expanded.value
    ? presentation.surfaceRef.value
    : presentation.dockRef.value
  targetSurface?.focus({ preventScroll: true })
}

useResizeObserver(presentation.dockRef, () => {
  const dock = presentation.dockRef.value
  if (!dock || presentation.expanded.value || closing.value) return
  uiLayout.setAudioDockHeight(window.innerHeight - dock.getBoundingClientRect().top)
})

watch(
  [() => store.hasPlaylist, presentation.expanded, closing],
  ([visible, expanded, isClosing]) => {
    if (!visible || expanded || isClosing) {
      uiLayout.resetAudioDock()
    }
  },
  { immediate: true }
)

watch(
  () => store.playbackNotice,
  (notice) => {
    if (!notice || notice.ts === lastNoticeTs) return
    lastNoticeTs = notice.ts
    if (notice.type === 'error') {
      toast.error(notice.message)
    } else if (notice.type === 'warning') {
      toast.warning(notice.message)
    } else {
      toast.info(notice.message)
    }
  }
)

if (page) {
  void applyPlaylist(fileDataStore.filterFileByType('audio'))
  presentation.expand()
  watch(
    () => store.currentTrack?.name,
    (name) => {
      if (name) page.switchFile(name)
    }
  )
}

onBeforeUnmount(() => {
  if (page) store.clearPlaylist()
  uiLayout.resetAudioDock()
})
</script>

<style scoped>
.audio-player-root {
  z-index: 1500;
  pointer-events: none;
}
</style>
