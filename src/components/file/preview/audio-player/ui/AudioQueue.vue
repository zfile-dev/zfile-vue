<template>
  <section class="zf-audio-queue" aria-label="播放列表" data-testid="audio-playlist">
    <header class="zf-audio-queue__header">
      <div class="min-w-0">
        <h2>播放列表</h2>
        <p class="truncate" :title="playlistName">{{ store.trackCount }} 首 · {{ playlistName }}</p>
      </div>
      <div class="flex shrink-0 items-center">
        <AudioButton
          v-if="expanded"
          aria-label="收起播放器"
          title="收起播放器"
          data-testid="audio-minimize-from-queue"
          @click="minimize"
          ><i-mdi-minus class="h-5 w-5"
        /></AudioButton>
        <AudioButton aria-label="关闭播放列表" @click="closeQueue"
          ><i-mdi-close class="h-5 w-5"
        /></AudioButton>
      </div>
    </header>
    <div
      ref="listRef"
      class="zf-audio-queue__list"
      role="listbox"
      aria-label="歌曲"
      @keydown="navigateQueue"
    >
      <button
        v-for="(track, index) in store.playlist"
        :key="track.key"
        :ref="(element) => setTrackRow(element, track.key)"
        type="button"
        class="zf-audio-queue__track"
        role="option"
        :aria-selected="index === store.currentIndex"
        :data-current="index === store.currentIndex"
        :data-track-key="track.key"
        @click="playTrack(index)"
      >
        <span class="zf-audio-queue__index"
          ><i-mdi-volume-high
            v-if="index === store.currentIndex && store.isPlaying"
            class="h-4 w-4"
          /><template v-else>{{ String(index + 1).padStart(2, '0') }}</template></span
        >
        <div class="zf-audio-queue__cover">
          <AudioCover
            :url="store.metadataCache[track.key]?.coverBlobUrl"
            :alt="store.metadataCache[track.key]?.title || track.name"
          />
        </div>
        <span class="min-w-0 flex-1"
          ><span class="zf-audio-queue__name">{{
            store.metadataCache[track.key]?.title || track.name
          }}</span
          ><span v-if="store.metadataCache[track.key]?.artist" class="zf-audio-queue__artist">{{
            store.metadataCache[track.key].artist
          }}</span></span
        >
        <i-mdi-loading
          v-if="index === store.currentIndex && store.isMetadataLoading"
          class="h-4 w-4 shrink-0 animate-spin"
        />
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref, watch, type ComponentPublicInstance } from 'vue'
import AudioButton from '~/components/file/preview/audio-player/ui/AudioButton.vue'
import AudioCover from '~/components/file/preview/audio-player/ui/AudioCover.vue'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'
const { store, playlistName, expanded, closeQueue, minimize, seek, play } = useAudioPresentation()
const listRef = ref<HTMLElement | null>(null)
const trackRows = new Map<string, HTMLElement>()
function setTrackRow(element: Element | ComponentPublicInstance | null, key: string) {
  if (element instanceof HTMLElement) trackRows.set(key, element)
  else trackRows.delete(key)
}
function revealCurrent() {
  const list = listRef.value
  const track = store.currentTrack
  const currentRow = track ? trackRows.get(track.key) : undefined
  if (!list || !currentRow) return
  const listRect = list.getBoundingClientRect()
  const rowRect = currentRow.getBoundingClientRect()
  if (rowRect.top < listRect.top) list.scrollTop += rowRect.top - listRect.top
  else if (rowRect.bottom > listRect.bottom) list.scrollTop += rowRect.bottom - listRect.bottom
}
function playTrack(index: number) {
  if (index === store.currentIndex) {
    seek(0)
    play()
  } else store.playTrackAt(index)
}
function navigateQueue(event: KeyboardEvent) {
  if (
    !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key) ||
    !(event.target instanceof HTMLButtonElement)
  )
    return
  const buttons = Array.from(
    listRef.value?.querySelectorAll<HTMLButtonElement>('button[data-track-key]') ?? []
  )
  const index = buttons.indexOf(event.target)
  if (index < 0) return
  event.preventDefault()
  event.stopPropagation()
  const next =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? buttons.length - 1
        : Math.min(buttons.length - 1, Math.max(0, index + (event.key === 'ArrowUp' ? -1 : 1)))
  buttons[next]?.focus({ preventScroll: true })
  buttons[next]?.scrollIntoView({ block: 'nearest' })
}
watch(
  () => store.currentIndex,
  () => {
    void nextTick(revealCurrent)
  },
  { flush: 'post' }
)
onMounted(() => {
  void nextTick(revealCurrent)
})
</script>

<style scoped>
.zf-audio-queue {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  color: var(--zf-audio-ink);
  background: var(--zf-audio-surface);
  border-radius: 14px;
  overflow: hidden;
}
.zf-audio-queue__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  gap: 8px;
  padding: 18px 14px 16px 20px;
  border-bottom: 1px solid var(--zf-audio-line);
}
.zf-audio-queue__header h2 {
  font-size: 15px;
  font-weight: 550;
  margin: 0;
}
.zf-audio-queue__header p {
  color: var(--zf-audio-muted);
  font-size: 11px;
  margin: 5px 0 0;
}
.zf-audio-queue__list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--zf-audio-line) transparent;
  padding: 8px;
}
.zf-audio-queue__track {
  display: flex;
  align-items: center;
  width: 100%;
  gap: 10px;
  border: none;
  border-radius: var(--zf-radius-md);
  min-height: 68px;
  padding: 11px 10px;
  text-align: left;
  background: transparent;
  color: var(--zf-audio-muted);
  cursor: pointer;
}
.zf-audio-queue__track:hover {
  background: var(--zf-audio-hover);
}
.zf-audio-queue__track[data-current='true'] {
  color: var(--zf-audio-accent-text);
  background: var(--zf-audio-selection);
}
.zf-audio-queue__track:focus-visible {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: -2px;
}
.zf-audio-queue__index {
  display: flex;
  justify-content: center;
  flex-shrink: 0;
  width: 20px;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}
.zf-audio-queue__cover {
  width: 39px;
  height: 39px;
  flex-shrink: 0;
  border-radius: 5px;
  overflow: hidden;
}
.zf-audio-queue__name {
  display: block;
  color: var(--zf-audio-ink);
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.zf-audio-queue__artist {
  display: block;
  font-size: 11px;
  color: var(--zf-audio-muted);
  margin-top: 5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
