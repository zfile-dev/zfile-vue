import { onBeforeUnmount, type Ref, watch } from 'vue'
import { resolveFileUrls } from '~/composables/file/deferredUrls'
import useAudioPlayerStore, { PlayMode } from '~/stores/audio-player'

const MEDIA_ERROR_REASON: Record<number, string> = {
  1: '加载被中止',
  2: '网络错误',
  3: '解码失败',
  4: '音频格式不受支持',
}

export default function useAudioEngine(audioRef: Ref<HTMLAudioElement | null>) {
  const store = useAudioPlayerStore()
  let boundElement: HTMLAudioElement | null = null

  const resolveTrackUrl = (url: string): string => {
    if (!url) return ''
    try {
      return new URL(url, window.location.href).href
    } catch {
      return url
    }
  }

  const isTrackLoaded = (trackUrl?: string): boolean => {
    if (!audioRef.value || !trackUrl) return false
    const current = audioRef.value.currentSrc || audioRef.value.src
    if (!current) return false
    return current === resolveTrackUrl(trackUrl)
  }

  const syncProgressFromElement = () => {
    if (!audioRef.value) return
    const duration = Number.isFinite(audioRef.value.duration) ? audioRef.value.duration : 0
    store.syncProgress(audioRef.value.currentTime || 0, duration)
  }

  const syncBufferedFromElement = () => {
    const element = audioRef.value
    if (!element) return
    const duration = Number.isFinite(element.duration) ? element.duration : 0
    if (duration <= 0) {
      store.syncBuffered(0)
      return
    }
    // 只统计覆盖当前播放位置的那一段，跨 seek 产生的其它区间对用户没有意义
    const ranges = element.buffered
    const position = element.currentTime
    let bufferedEnd = 0
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.start(i) <= position && ranges.end(i) >= position) {
        bufferedEnd = ranges.end(i)
        break
      }
    }
    store.syncBuffered((bufferedEnd / duration) * 100)
  }

  // timeupdate 仅约 4Hz，播放时用 rAF 逐帧同步，标签页隐藏时回退 timeupdate。
  let progressRafId: number | null = null

  const progressLoop = () => {
    syncProgressFromElement()
    syncBufferedFromElement()
    progressRafId = requestAnimationFrame(progressLoop)
  }

  const startProgressLoop = () => {
    if (progressRafId === null) {
      progressRafId = requestAnimationFrame(progressLoop)
    }
  }

  const stopProgressLoop = () => {
    if (progressRafId !== null) {
      cancelAnimationFrame(progressRafId)
      progressRafId = null
    }
  }

  const handlePlay = () => {
    const buffering = (audioRef.value?.readyState ?? 0) < HTMLMediaElement.HAVE_FUTURE_DATA
    store.markPlaying()
    store.setBuffering(buffering)
    if (!buffering) store.clearPlaybackNotice()
    startProgressLoop()
  }

  const handlePlaying = () => {
    store.markPlaying()
    store.clearPlaybackNotice()
    startProgressLoop()
  }

  const handlePause = () => {
    store.markPaused()
    stopProgressLoop()
    syncProgressFromElement()
  }

  const handleProgress = () => {
    syncBufferedFromElement()
  }

  const handleWaiting = () => {
    store.setBuffering(true)
  }

  const handleCanPlay = () => {
    store.setBuffering(false)
  }

  const handleTimeUpdate = () => {
    syncProgressFromElement()
  }

  const handleLoadedMetadata = () => {
    syncProgressFromElement()
  }

  const handleDurationChange = () => {
    syncProgressFromElement()
  }

  const handleEnded = () => {
    stopProgressLoop()
    if (store.playMode === PlayMode.SINGLE) {
      replayCurrent()
      return
    }

    const nextIdx = store.getNextIndex()
    if (nextIdx >= 0 && nextIdx !== store.currentIndex) {
      store.playTrackAt(nextIdx)
    } else if (nextIdx >= 0 && nextIdx === store.currentIndex) {
      replayCurrent()
    } else {
      store.markPaused()
    }
  }

  const handleError = () => {
    const name = store.currentTrack?.name || '当前音频'
    const errorCode = audioRef.value?.error?.code
    const reason = errorCode ? MEDIA_ERROR_REASON[errorCode] || '未知错误' : '未知错误'
    store.markPaused()
    store.setPlaybackNotice({
      type: 'error',
      code: 'MEDIA_ERROR',
      message: `${name} 播放失败：${reason}`,
    })
    console.warn('[AudioEngine] media error', { name, errorCode, reason })
  }

  const replayCurrent = () => {
    if (!audioRef.value) return
    audioRef.value.currentTime = 0
    audioRef.value.play().catch(() => {})
  }

  const ELEMENT_EVENTS: Array<[string, () => void]> = [
    ['play', handlePlay],
    ['playing', handlePlaying],
    ['pause', handlePause],
    ['waiting', handleWaiting],
    ['canplay', handleCanPlay],
    ['timeupdate', handleTimeUpdate],
    ['progress', handleProgress],
    ['loadedmetadata', handleLoadedMetadata],
    ['durationchange', handleDurationChange],
    ['ended', handleEnded],
    ['error', handleError],
  ]

  /** iOS Safari 可能静默忽略 volume 赋值，需要写入后回读才能判断是否可调。 */
  const detectVolumeSupport = (element: HTMLAudioElement): boolean => {
    const original = element.volume
    const probe = original > 0.5 ? 0.4 : 0.6
    element.volume = probe
    const supported = Math.abs(element.volume - probe) < 0.01
    element.volume = original
    return supported
  }

  /** 使用 playback 媒体会话，避免音乐播放跟随 iPhone 静音拨片。 */
  const applyPlaybackAudioSession = () => {
    const audioSession = (navigator as Navigator & { audioSession?: { type?: string } })
      .audioSession
    if (!audioSession) return
    try {
      audioSession.type = 'playback'
    } catch {
      // 浏览器不认这个取值时忽略
    }
  }

  const attach = (): boolean => {
    const element = audioRef.value
    if (!element) return false
    if (boundElement === element) return true
    if (boundElement) detach()

    for (const [event, handler] of ELEMENT_EVENTS) {
      element.addEventListener(event, handler)
    }

    applyPlaybackAudioSession()
    store.setVolumeControlSupport(detectVolumeSupport(element))

    element.volume = store.volume
    element.muted = store.muted
    element.playbackRate = store.playbackRate

    boundElement = element
    return true
  }

  const detach = () => {
    if (!boundElement) return
    stopProgressLoop()
    for (const [event, handler] of ELEMENT_EVENTS) {
      boundElement.removeEventListener(event, handler)
    }
    boundElement.pause()
    boundElement = null
    store.markPaused()
  }

  const requestSource = async () => {
    const track = store.currentTrack
    if (!track?.source) return
    audioRef.value?.pause()
    try {
      await resolveFileUrls([track.source])
      if (store.currentTrack !== track || !audioRef.value) return
      if (track.source.url) {
        track.url = track.source.url
        return
      }
    } catch {
      if (store.currentTrack !== track || !audioRef.value) return
    }
    store.markPaused()
    store.setPlaybackNotice({ type: 'error', message: '音频链接加载失败，请重试或切换曲目' })
  }

  const play = async () => {
    const element = audioRef.value
    if (!attach() || !element || !store.currentTrack) return false
    if (!store.currentTrack.url) {
      void requestSource()
      return false
    }
    // 在用户手势的同步调用栈内执行 play()，中间不能等待异步操作。
    if (!isTrackLoaded(store.currentTrack.url)) {
      applySource(store.currentIndex)
    }
    try {
      await element.play()
      store.clearPlaybackNotice()
      return true
    } catch (error: unknown) {
      const errorName =
        typeof error === 'object' && error && 'name' in error
          ? (error as { name?: unknown }).name
          : undefined
      const autoplayBlocked = errorName === 'NotAllowedError'
      store.markPaused()
      store.setPlaybackNotice({
        type: autoplayBlocked ? 'warning' : 'error',
        code: autoplayBlocked ? 'AUTOPLAY_BLOCKED' : 'PLAY_FAILED',
        message: autoplayBlocked
          ? '浏览器拦截了自动播放，请点击播放按钮继续'
          : '音频播放失败，请重试或切换其他音频',
      })
      console.warn('[AudioEngine] play failed', {
        autoplayBlocked,
        name: store.currentTrack.name,
      })
      return false
    }
  }

  const pause = () => {
    audioRef.value?.pause()
  }

  const togglePlay = async () => {
    if (store.isPlaying) {
      pause()
    } else {
      await play()
    }
  }

  const seek = (time: number) => {
    const element = audioRef.value
    if (!element) return
    // 优先用元素自身的 duration：store.duration 在元数据就绪前为 0，会把所有 seek 压成 0
    const duration = Number.isFinite(element.duration) ? element.duration : store.duration
    const target = duration > 0 ? Math.min(time, duration) : time
    element.currentTime = Math.max(0, target)
    syncProgressFromElement()
  }

  const applySource = (index: number): boolean => {
    const element = audioRef.value
    if (!element) return false
    const track = store.playlist[index]
    if (!track?.url) return false
    if (!isTrackLoaded(track.url)) {
      console.info('[AudioEngine] load track', { index, name: track.name })
      element.src = track.url
      store.syncProgress(0, 0)
      store.syncBuffered(0)
      store.clearPlaybackNotice()
      element.load()
    }
    return true
  }

  const loadTrack = (index: number, autoplay = true): boolean => {
    if (!attach()) return false
    if (!applySource(index)) return false
    if (autoplay) void play()
    return true
  }

  watch(
    [
      () => store.currentTrack?.url || '',
      () => store.currentIndex,
      () => audioRef.value,
      () => store.currentTrack,
    ],
    ([trackUrl, newIndex, element], oldValue) => {
      const [oldTrackUrl, oldIndex, oldElement] = oldValue || ['', -1, null]
      if (!element) return
      if (newIndex < 0 || newIndex >= store.playlist.length) return
      const track = store.playlist[newIndex]
      if (!track) return
      if (!trackUrl) {
        void requestSource()
        return
      }
      const loaded = isTrackLoaded(trackUrl)
      // 优先跟踪 URL 变化，避免切列表但索引值相同导致漏加载
      if (trackUrl !== oldTrackUrl || newIndex !== oldIndex || element !== oldElement || !loaded) {
        loadTrack(newIndex, true)
      }
    },
    { immediate: true }
  )

  watch([() => store.volume, () => store.muted], ([vol, muted]) => {
    if (!audioRef.value) return
    audioRef.value.volume = vol
    audioRef.value.muted = muted
  })

  watch(
    () => store.playbackRate,
    (rate) => {
      if (audioRef.value) {
        audioRef.value.playbackRate = rate
      }
    }
  )

  onBeforeUnmount(() => {
    detach()
  })

  return {
    play,
    pause,
    togglePlay,
    seek,
    loadTrack,
    destroyPlayer: detach,
  }
}
