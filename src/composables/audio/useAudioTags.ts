import { onBeforeUnmount, watch } from 'vue'
import type { IAudioMetadata } from 'music-metadata'
import useAudioPlayerStore, {
  type AudioTrack,
  type AudioTrackMetadata,
  type LyricsData,
} from '~/stores/audio-player'
import { resolveFileUrls } from '~/composables/file/deferredUrls'
import useSetting from '~/composables/header/useSetting'
import { fetchAudioTags, loadMusicMetadata } from '~/composables/audio/audioTagReader'
import { extractInternalLyrics, parseExternalLrc } from '~/composables/audio/lyricsParser'

export default function useAudioTags() {
  const store = useAudioPlayerStore()
  const { zfileSettingCache } = useSetting()

  let abortController: AbortController | null = null
  let prefetchController: AbortController | null = null
  let activeRequestKey: string | null = null

  const isParseEnabled = () => zfileSettingCache.value.audio?.parseMetadata !== false

  function decodeLrcBuffer(buffer: ArrayBuffer): string {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
    } catch {
      try {
        return new TextDecoder('gb18030').decode(buffer)
      } catch {
        return new TextDecoder('utf-8').decode(buffer)
      }
    }
  }

  function normalizeCodecName(raw?: string, container?: string): string | undefined {
    const source = (raw || container || '').toUpperCase()
    if (!source) return undefined
    if (source.includes('FLAC')) return 'FLAC'
    if (source.includes('ALAC')) return 'ALAC'
    if (source.includes('MPEG 1 LAYER 3') || source.includes('MP3')) return 'MP3'
    if (source.includes('AAC')) return 'AAC'
    if (source.includes('OPUS')) return 'OPUS'
    if (source.includes('VORBIS') || source.includes('OGG')) return 'OGG'
    if (source.includes('PCM') || source.includes('WAVE') || source.includes('WAV')) return 'WAV'
    if (source.includes('DSD') || source.includes('DSF')) return 'DSD'
    if (source.includes('APE')) return 'APE'
    return source.split(/[\s/]/)[0]
  }

  async function tryExternalLrc(
    track: AudioTrack,
    signal: AbortSignal
  ): Promise<LyricsData | null> {
    const lrcUrl = track.lyricsFile?.url
    if (!lrcUrl) return null

    const resp = await fetch(lrcUrl, { signal })
    if (!resp.ok) return null

    return parseExternalLrc(decodeLrcBuffer(await resp.arrayBuffer()))
  }

  async function buildMetadata(tags: IAudioMetadata): Promise<AudioTrackMetadata> {
    const { common, format } = tags
    const result: AudioTrackMetadata = {}

    if (common.title) result.title = common.title
    if (common.artist) result.artist = common.artist
    if (common.album) result.album = common.album
    const codec = normalizeCodecName(format.codec, format.container)
    if (codec) result.codec = codec
    if (format.bitsPerSample) result.bitsPerSample = format.bitsPerSample
    if (format.sampleRate) result.sampleRate = format.sampleRate
    if (format.bitrate) result.bitrate = format.bitrate

    const mm = await loadMusicMetadata()
    const cover = mm.selectCover(common.picture)
    if (cover) {
      const blob = new Blob([new Uint8Array(cover.data)], { type: cover.format })
      result.coverBlobUrl = URL.createObjectURL(blob)
    }

    return result
  }

  async function loadTags(
    track: AudioTrack,
    options: { signal: AbortSignal; isStale: () => boolean; silent?: boolean }
  ) {
    const { signal, isStale, silent = false } = options
    const cacheKey = track.key
    const parseEnabled = isParseEnabled()
    const needMetadata = parseEnabled && !store.metadataCache[cacheKey]
    const needLyrics = store.lyricsCache[cacheKey] === undefined
    if (!needMetadata && !needLyrics) return

    if (!silent) {
      if (needMetadata) store.setMetadataLoading(true)
      if (needLyrics) store.setLyricsLoading(true)
    }

    try {
      const files = [track.source, track.lyricsFile].filter((item) => !!item)
      await resolveFileUrls(files)
      if (isStale() || signal.aborted) return
      if (!track.url && track.source?.url) track.url = track.source.url
      if (!track.url) {
        if (!silent) {
          store.setMetadataLoading(false)
          store.setLyricsLoading(false)
        }
        return
      }
      // 外部 LRC 不受音频标签解析开关限制。
      let lyricsResolved = false
      if (needLyrics) {
        const external = await tryExternalLrc(track, signal)
        if (isStale()) return
        if (external) {
          store.cacheLyrics(cacheKey, external)
          lyricsResolved = true
        }
      }

      const needInternalLyrics = needLyrics && !lyricsResolved
      if (!needMetadata && !needInternalLyrics) return

      if (!parseEnabled) {
        if (needInternalLyrics) store.cacheLyrics(cacheKey, null)
        return
      }

      const tags = await fetchAudioTags(track.url, signal, track.source?.size)
      if (isStale()) return

      if (!tags) {
        if (needMetadata) store.cacheMetadata(cacheKey, {})
        if (needInternalLyrics) store.cacheLyrics(cacheKey, null)
        return
      }

      if (needInternalLyrics) {
        const internal = await extractInternalLyrics(tags)
        if (isStale()) return
        store.cacheLyrics(cacheKey, internal)
      }

      if (needMetadata) {
        const metadata = await buildMetadata(tags)
        if (isStale()) {
          if (metadata.coverBlobUrl) URL.revokeObjectURL(metadata.coverBlobUrl)
          return
        }
        store.cacheMetadata(cacheKey, metadata)
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.warn('[AudioTags] 解析失败', track.name)
      if (isStale()) return
      // 解析异常时缓存空元信息，歌词留待网络恢复后重试。
      if (needMetadata) store.cacheMetadata(cacheKey, {})
      if (!silent) {
        store.setMetadataLoading(false)
        store.setLyricsLoading(false)
      }
    }
  }

  async function prefetchNextTrack() {
    const index = store.peekNextIndex(false)
    if (index < 0 || index === store.currentIndex) return
    const track = store.playlist[index]
    if (!track) return
    if (store.metadataCache[track.key] && store.lyricsCache[track.key] !== undefined) return

    prefetchController = new AbortController()
    const controller = prefetchController
    await loadTags(track, {
      signal: controller.signal,
      isStale: () => prefetchController !== controller,
      silent: true,
    })
  }

  watch(
    () => store.currentTrack,
    async (track) => {
      abortController?.abort()
      abortController = null
      prefetchController?.abort()
      prefetchController = null
      activeRequestKey = null
      store.setMetadataLoading(false)
      store.setLyricsLoading(false)

      if (!track) return

      abortController = new AbortController()
      const controller = abortController
      activeRequestKey = track.key
      await loadTags(track, {
        signal: controller.signal,
        isStale: () => activeRequestKey !== track.key,
      })

      if (activeRequestKey !== track.key) return
      await prefetchNextTrack()
    },
    { immediate: true }
  )

  onBeforeUnmount(() => {
    abortController?.abort()
    abortController = null
    prefetchController?.abort()
    prefetchController = null
    activeRequestKey = null
  })
}
