import { onBeforeUnmount, watch } from 'vue'
import useAudioPlayerStore from '~/stores/audio-player'

export interface MediaSessionControls {
  play: () => void | Promise<unknown>
  pause: () => void
  seek: (_time: number) => void
}

const DEFAULT_SEEK_OFFSET = 10

type MediaSessionActionName = Parameters<MediaSession['setActionHandler']>[0]

/** 浏览器注册媒体操作回调后不再执行默认动作，回调必须驱动播放引擎。 */
export default function useMediaSession(controls: MediaSessionControls) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
    return
  }

  const store = useAudioPlayerStore()
  const mediaSession = navigator.mediaSession
  const registeredActions: MediaSessionActionName[] = []

  const setHandler = (action: MediaSessionActionName, handler: MediaSessionActionHandler) => {
    try {
      mediaSession.setActionHandler(action, handler)
      registeredActions.push(action)
    } catch {
      // 浏览器不支持该 action，忽略
    }
  }

  watch(
    [() => store.currentTrack, () => store.currentMetadata],
    ([track, meta]) => {
      if (!track) {
        mediaSession.metadata = null
        return
      }
      mediaSession.metadata = new MediaMetadata({
        title: meta?.title || track.name,
        artist: meta?.artist || 'ZFile Audio',
        album: meta?.album || '',
        artwork: meta?.coverBlobUrl
          ? [
              {
                src: meta.coverBlobUrl,
                sizes: '512x512',
              },
            ]
          : [],
      })
    },
    { immediate: true }
  )

  watch(
    () => store.isPlaying,
    (playing) => {
      mediaSession.playbackState = playing ? 'playing' : 'paused'
    }
  )

  // 浏览器会按 playbackRate 自行外推位置，无需逐帧上报；秒级同步即可覆盖播放与 seek 两种情况。
  const syncPositionState = () => {
    if (typeof mediaSession.setPositionState !== 'function') return
    const duration = store.duration
    if (!Number.isFinite(duration) || duration <= 0) return
    try {
      mediaSession.setPositionState({
        duration,
        playbackRate: store.playbackRate || 1,
        position: Math.max(0, Math.min(store.currentTime, duration)),
      })
    } catch {
      // position/duration 组合非法（如切歌瞬间），跳过本次上报
    }
  }

  watch(
    [() => Math.floor(store.currentTime), () => store.duration, () => store.playbackRate],
    syncPositionState
  )

  setHandler('play', () => {
    void controls.play()
  })

  setHandler('pause', () => {
    controls.pause()
  })

  setHandler('stop', () => {
    controls.pause()
  })

  setHandler('previoustrack', () => {
    store.playPrev()
  })

  setHandler('nexttrack', () => {
    store.playNext()
  })

  setHandler('seekto', (details) => {
    if (details.seekTime == null) return
    controls.seek(details.seekTime)
  })

  setHandler('seekbackward', (details) => {
    const offset = details.seekOffset || DEFAULT_SEEK_OFFSET
    controls.seek(Math.max(0, store.currentTime - offset))
  })

  setHandler('seekforward', (details) => {
    const offset = details.seekOffset || DEFAULT_SEEK_OFFSET
    const limit = store.duration > 0 ? store.duration : store.currentTime + offset
    controls.seek(Math.min(limit, store.currentTime + offset))
  })

  onBeforeUnmount(() => {
    for (const action of registeredActions) {
      try {
        mediaSession.setActionHandler(action, null)
      } catch {
        // 浏览器可能不支持注销该媒体操作。
      }
    }
    registeredActions.length = 0
    mediaSession.metadata = null
    mediaSession.playbackState = 'none'
  })
}
