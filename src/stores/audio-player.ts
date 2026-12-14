import type { FileListItem } from '~/stores/file-data'
import { defineStore } from 'pinia'
import { formatClock } from '~/utils'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

export interface AudioTrack {
  /** 元信息和歌词用曲目标识作为缓存键，预签名 URL 会随请求变化。 */
  key: string
  name: string
  url: string
  source?: FileListItem
  lyricsFile?: FileListItem
}

export interface AudioTrackMetadata {
  title?: string
  artist?: string
  album?: string
  coverBlobUrl?: string
  codec?: string
  bitsPerSample?: number
  sampleRate?: number
  bitrate?: number
}

export interface LyricsWord {
  time: number
  text: string
}

export interface AudioPlaybackNotice {
  type: 'info' | 'warning' | 'error'
  message: string
  code?: string
  ts: number
}

export interface LyricsLine {
  time: number
  text: string
  words?: LyricsWord[]
  translation?: string
  translationWords?: LyricsWord[]
}

export interface LyricsData {
  source: 'external' | 'internal-synced' | 'internal-unsynced'
  synced: boolean
  lines: LyricsLine[]
}

export enum PlayMode {
  SEQUENTIAL = 'sequential',
  SINGLE = 'single',
  RANDOM = 'random',
}

const STORAGE_KEY = 'zfile-audio-player-v2'

const DEFAULT_UNMUTE_VOLUME = 1
const persistedPreference = useStorage<Record<string, unknown>>(STORAGE_KEY, {})

function loadPersistedState() {
  return persistedPreference.value || null
}

function fisherYatesShuffle(length: number): number[] {
  const indices = Array.from({ length }, (_, i) => i)
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[indices[i], indices[j]] = [indices[j], indices[i]]
  }
  return indices
}

function moveIndexToFront(indices: number[], currentIndex: number): number[] {
  if (currentIndex < 0 || indices.length === 0) return indices
  const currentPos = indices.indexOf(currentIndex)
  if (currentPos > 0) {
    ;[indices[0], indices[currentPos]] = [indices[currentPos], indices[0]]
  }
  return indices
}

function reshuffleAvoidingRepeat(length: number, lastIndex: number): number[] {
  const indices = fisherYatesShuffle(length)
  if (length > 1 && indices[0] === lastIndex) {
    ;[indices[0], indices[length - 1]] = [indices[length - 1], indices[0]]
  }
  return indices
}

const persisted = loadPersistedState()

const useAudioPlayerStore = defineStore('audioPlayer', {
  state: () => ({
    playlist: [] as AudioTrack[],
    currentIndex: -1,

    isPlaying: false,
    isBuffering: false,
    currentTime: 0,
    duration: 0,
    bufferedPercent: 0,
    playbackNotice: null as AudioPlaybackNotice | null,

    metadataCache: {} as Record<string, AudioTrackMetadata>,
    isMetadataLoading: false,

    volume: (persisted?.volume as number) ?? 1,
    muted: (persisted?.muted as boolean) ?? false,
    playbackRate: (persisted?.playbackRate as number) ?? 1,
    playMode: (persisted?.playMode as PlayMode) ?? PlayMode.SEQUENTIAL,
    isListLoop: (persisted?.isListLoop as boolean) ?? true,

    canControlVolume: true,

    shuffledIndices: [] as number[],

    isPlaylistOpen: false,
    isMobileExpanded: false,

    lyricsCache: {} as Record<string, LyricsData | null>,
    isLyricsLoading: false,
    isLyricsVisible: (persisted?.isLyricsVisible as boolean) ?? true,
    showLyricsTranslation: (persisted?.showLyricsTranslation as boolean) ?? true,
  }),

  getters: {
    currentTrack: (state): AudioTrack | null =>
      state.currentIndex >= 0 && state.currentIndex < state.playlist.length
        ? state.playlist[state.currentIndex]
        : null,

    currentMetadata(): AudioTrackMetadata | null {
      const track = this.currentTrack
      return track ? (this.metadataCache[track.key] ?? null) : null
    },

    hasPlaylist: (state): boolean => state.playlist.length > 0,

    isSilent: (state): boolean => state.muted || state.volume === 0,

    trackCount: (state): number => state.playlist.length,

    progressPercent: (state): number =>
      state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0,

    formattedCurrentTime: (state): string => formatClock(state.currentTime),

    formattedDuration: (state): string => formatClock(state.duration),

    currentLyrics(): LyricsData | null {
      const track = this.currentTrack
      return track ? (this.lyricsCache[track.key] ?? null) : null
    },

    sidebarActiveTab(state): 'lyrics' | 'playlist' | null {
      if (state.isLyricsVisible) return 'lyrics'
      if (state.isPlaylistOpen) return 'playlist'
      return null
    },
  },

  actions: {
    setPlaylist(tracks: AudioTrack[], startIndex = 0) {
      const survivingKeys = new Set(tracks.map((track) => track.key))
      for (const [key, meta] of Object.entries(this.metadataCache)) {
        if (survivingKeys.has(key)) continue
        if (meta.coverBlobUrl) URL.revokeObjectURL(meta.coverBlobUrl)
        delete this.metadataCache[key]
      }
      for (const key of Object.keys(this.lyricsCache)) {
        if (!survivingKeys.has(key)) delete this.lyricsCache[key]
      }
      const playing = this.currentTrack
      if (playing) {
        const next = tracks.find((track) => track.key === playing.key)
        if (next && playing.url) next.url = playing.url
      }

      this.playlist = tracks
      if (tracks.length > 0) {
        this.setCurrentIndex(Math.max(0, Math.min(startIndex, tracks.length - 1)))
      } else {
        this.setCurrentIndex(-1)
      }
      if (this.playMode === PlayMode.RANDOM && tracks.length > 0) {
        this.shuffledIndices = moveIndexToFront(
          fisherYatesShuffle(tracks.length),
          this.currentIndex
        )
      } else {
        this.shuffledIndices = []
      }
    },

    clearPlaylist() {
      for (const meta of Object.values(this.metadataCache)) {
        if (meta.coverBlobUrl) URL.revokeObjectURL(meta.coverBlobUrl)
      }
      this.playlist = []
      this.setCurrentIndex(-1)
      this.shuffledIndices = []
      this.isPlaying = false
      this.isBuffering = false
      this.currentTime = 0
      this.duration = 0
      this.bufferedPercent = 0
      this.playbackNotice = null
      this.metadataCache = {}
      this.isMetadataLoading = false
      this.closeSidebar()
      this.isMobileExpanded = false
      this.lyricsCache = {}
      this.isLyricsLoading = false
    },

    /** 刷新签名 URL 时保留正在播放的地址，否则会触发重新加载。 */
    refreshTrackUrls(tracks: AudioTrack[]) {
      const limit = Math.min(tracks.length, this.playlist.length)
      for (let i = 0; i < limit; i++) {
        if (i === this.currentIndex) continue
        if (this.playlist[i].key !== tracks[i].key) continue
        this.playlist[i] = tracks[i]
      }
    },

    setCurrentIndex(index: number) {
      this.currentIndex = index
      const track = this.currentTrack
      this.isMetadataLoading = Boolean(track && !this.metadataCache[track.key])
      this.isLyricsLoading = Boolean(track && this.lyricsCache[track.key] === undefined)
    },

    playTrackAt(index: number) {
      if (index < 0 || index >= this.playlist.length) return
      // 手动切歌只移动随机队列的游标，重新洗牌会让刚听过的曲目重复出现。
      this.setCurrentIndex(index)
    },

    /** 只读查询不触发洗牌，随机队列末尾返回 -1。 */
    peekNextIndex(respectSingleLoop = true): number {
      if (this.playlist.length === 0) return -1
      if (respectSingleLoop && this.playMode === PlayMode.SINGLE) return this.currentIndex

      if (this.playMode === PlayMode.RANDOM && this.shuffledIndices.length > 0) {
        const nextPos = this.shuffledIndices.indexOf(this.currentIndex) + 1
        if (nextPos >= this.shuffledIndices.length) return -1
        return this.shuffledIndices[nextPos]
      }

      const next = this.currentIndex + 1
      if (next >= this.playlist.length) {
        return this.isListLoop ? 0 : -1
      }
      return next
    },

    getNextIndex(respectSingleLoop = true): number {
      const peeked = this.peekNextIndex(respectSingleLoop)
      if (peeked >= 0) return peeked

      if (this.playMode === PlayMode.RANDOM && this.shuffledIndices.length > 0 && this.isListLoop) {
        this.shuffledIndices = reshuffleAvoidingRepeat(this.playlist.length, this.currentIndex)
        return this.shuffledIndices[0]
      }
      return -1
    },

    getPrevIndex(respectSingleLoop = true): number {
      if (this.playlist.length === 0) return -1
      if (respectSingleLoop && this.playMode === PlayMode.SINGLE) return this.currentIndex

      if (this.playMode === PlayMode.RANDOM && this.shuffledIndices.length > 0) {
        const currentShufflePos = this.shuffledIndices.indexOf(this.currentIndex)
        const prevPos = currentShufflePos - 1
        if (prevPos < 0) {
          return this.isListLoop ? this.shuffledIndices[this.shuffledIndices.length - 1] : -1
        }
        return this.shuffledIndices[prevPos]
      }

      const prev = this.currentIndex - 1
      if (prev < 0) {
        return this.isListLoop ? this.playlist.length - 1 : -1
      }
      return prev
    },

    playNext() {
      const next = this.getNextIndex(false)
      if (next >= 0) this.setCurrentIndex(next)
    },

    playPrev() {
      const prev = this.getPrevIndex(false)
      if (prev >= 0) this.setCurrentIndex(prev)
    },

    cyclePlayMode() {
      const modes = [PlayMode.SEQUENTIAL, PlayMode.SINGLE, PlayMode.RANDOM]
      const currentIdx = modes.indexOf(this.playMode)
      this.playMode = modes[(currentIdx + 1) % modes.length]
      if (this.playMode === PlayMode.RANDOM) {
        this.shuffledIndices = moveIndexToFront(
          fisherYatesShuffle(this.playlist.length),
          this.currentIndex
        )
      } else {
        this.shuffledIndices = []
      }
      this.persistPreferences()
    },

    toggleListLoop() {
      this.isListLoop = !this.isListLoop
      this.persistPreferences()
    },

    setVolume(vol: number) {
      this.volume = Math.max(0, Math.min(1, vol))
      if (this.volume > 0) this.muted = false
      this.persistPreferences()
    },

    toggleMute() {
      // 音量为零时 muted 仍可能为 false，此时切换静音应一次恢复声音。
      if (this.isSilent) {
        this.muted = false
        if (this.volume === 0) {
          this.volume = DEFAULT_UNMUTE_VOLUME
        }
      } else {
        this.muted = true
      }
      this.persistPreferences()
    },

    setVolumeControlSupport(supported: boolean) {
      this.canControlVolume = supported
    },

    setPlaybackRate(rate: number) {
      this.playbackRate = rate
      this.persistPreferences()
    },

    markPlaying() {
      this.isPlaying = true
      this.isBuffering = false
    },

    markPaused() {
      this.isPlaying = false
      this.isBuffering = false
    },

    setBuffering(buffering: boolean) {
      this.isBuffering = buffering
    },

    syncProgress(time: number, dur: number) {
      this.currentTime = time
      this.duration = dur
    },

    syncBuffered(percent: number) {
      this.bufferedPercent = Math.max(0, Math.min(100, percent))
    },

    setPlaybackNotice(payload: Omit<AudioPlaybackNotice, 'ts'> & { ts?: number }) {
      this.playbackNotice = {
        ...payload,
        ts: payload.ts ?? Date.now(),
      }
    },

    clearPlaybackNotice() {
      this.playbackNotice = null
    },

    cacheMetadata(url: string, meta: AudioTrackMetadata) {
      const old = this.metadataCache[url]
      if (old?.coverBlobUrl && old.coverBlobUrl !== meta.coverBlobUrl) {
        URL.revokeObjectURL(old.coverBlobUrl)
      }
      this.metadataCache[url] = meta
      this.isMetadataLoading = false
    },

    setMetadataLoading(loading: boolean) {
      this.isMetadataLoading = loading
    },

    togglePlaylistOpen() {
      this.isPlaylistOpen = !this.isPlaylistOpen
      if (this.isPlaylistOpen) this.isLyricsVisible = false
    },

    toggleMobileExpanded() {
      this.isMobileExpanded = !this.isMobileExpanded
    },

    setSidebarTab(tab: 'lyrics' | 'playlist') {
      if (this.sidebarActiveTab === tab) {
        this.closeSidebar()
      } else if (tab === 'lyrics') {
        this.isLyricsVisible = true
        this.isPlaylistOpen = false
        this.persistPreferences()
      } else {
        this.isPlaylistOpen = true
        this.isLyricsVisible = false
        this.persistPreferences()
      }
    },

    closeSidebar() {
      this.isLyricsVisible = false
      this.isPlaylistOpen = false
      this.persistPreferences()
    },

    cacheLyrics(url: string, data: LyricsData | null) {
      this.lyricsCache[url] = data
      this.isLyricsLoading = false
    },

    setLyricsLoading(loading: boolean) {
      this.isLyricsLoading = loading
    },

    toggleLyricsVisible() {
      this.isLyricsVisible = !this.isLyricsVisible
      if (this.isLyricsVisible) this.isPlaylistOpen = false
      this.persistPreferences()
    },

    toggleLyricsTranslation() {
      this.showLyricsTranslation = !this.showLyricsTranslation
      this.persistPreferences()
    },

    persistPreferences() {
      persistedPreference.value = {
        volume: this.volume,
        muted: this.muted,
        playbackRate: this.playbackRate,
        playMode: this.playMode,
        isListLoop: this.isListLoop,
        isLyricsVisible: this.isLyricsVisible,
        showLyricsTranslation: this.showLyricsTranslation,
      }
    },
  },
})

registerUserPreference({
  key: STORAGE_KEY,
  ref: persistedPreference,
})

watch(
  persistedPreference,
  (value) => {
    const store = useAudioPlayerStore()
    if (typeof value.volume === 'number') store.volume = value.volume
    if (typeof value.muted === 'boolean') store.muted = value.muted
    if (typeof value.playbackRate === 'number') store.playbackRate = value.playbackRate
    if (Object.values(PlayMode).includes(value.playMode as PlayMode)) {
      store.playMode = value.playMode as PlayMode
    }
    if (typeof value.isListLoop === 'boolean') store.isListLoop = value.isListLoop
    if (typeof value.isLyricsVisible === 'boolean') store.isLyricsVisible = value.isLyricsVisible
    if (typeof value.showLyricsTranslation === 'boolean') {
      store.showLyricsTranslation = value.showLyricsTranslation
    }
  },
  {
    deep: true,
  }
)

export default useAudioPlayerStore
