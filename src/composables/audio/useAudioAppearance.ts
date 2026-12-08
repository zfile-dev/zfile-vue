import { computed, nextTick, onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue'
import { usePreferredReducedMotion, useStorage } from '@vueuse/core'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import {
  audioDayPalette,
  audioNightPalette,
  extractAudioPalette,
} from '~/utils/audio-player-palette'
import type {
  AudioPalette,
  AudioRecordStyle,
  AudioThemeMode,
} from '~/types/audio-player-appearance'

export default function useAudioAppearance(options: {
  cover: Ref<string | undefined>
  expanded: Ref<boolean>
  visible: Ref<boolean>
}) {
  const themeMode = useStorage<AudioThemeMode>('zfile-audio-theme', 'night')
  const recordStyle = useStorage<AudioRecordStyle>('zfile-audio-record-style', 'vinyl')
  const unregister = [
    registerUserPreference({ key: 'audio.theme', ref: themeMode }),
    registerUserPreference({ key: 'audio.recordStyle', ref: recordStyle }),
  ]
  const reducedMotion = usePreferredReducedMotion()
  const albumPalette = shallowRef<AudioPalette | null>(null)
  const paletteError = ref('')
  const paletteLoading = ref(false)
  const cache = new Map<string, AudioPalette>()
  let paletteToken = 0
  let transition: ViewTransition | null = null
  let themeAnimation: Animation | null = null
  let motionToken = 0
  const themeMotionSupported = typeof document.startViewTransition === 'function'
  const palette = computed(() => {
    if (themeMode.value === 'night') return audioNightPalette
    if (themeMode.value === 'album') return albumPalette.value ?? audioNightPalette
    if (themeMode.value !== 'day') throw new Error(`未知播放器主题：${themeMode.value}`)
    return audioDayPalette
  })
  const displayedPalette = shallowRef(palette.value)
  const variables = computed(() =>
    Object.fromEntries(
      Object.entries(displayedPalette.value).map(([key, value]) => [
        `--zf-audio-${key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())}`,
        value,
      ])
    )
  )

  watch(
    [options.cover, themeMode, options.visible],
    async ([url, mode, visible], _previous, onCleanup) => {
      const token = ++paletteToken
      paletteError.value = ''
      paletteLoading.value = false
      if (!visible) {
        cache.clear()
        return
      }
      if (mode !== 'album') return
      if (!url) {
        albumPalette.value = null
        return
      }
      const cached = cache.get(url)
      if (cached) {
        albumPalette.value = cached
        return
      }
      paletteLoading.value = true
      const image = new Image()
      image.src = url
      onCleanup(() => {
        image.src = ''
      })
      try {
        await image.decode()
        if (token !== paletteToken) return
        const canvas = document.createElement('canvas')
        canvas.width = 48
        canvas.height = 48
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) throw new Error('无法创建封面取色画布')
        context.drawImage(image, 0, 0, 48, 48)
        const nextPalette = extractAudioPalette(context.getImageData(0, 0, 48, 48).data)
        cache.set(url, nextPalette)
        albumPalette.value = nextPalette
      } catch (error) {
        if (token !== paletteToken) return
        console.error('[AudioAppearance] cover palette failed', { url, error })
        paletteError.value = '封面取色失败'
      } finally {
        if (token === paletteToken) paletteLoading.value = false
      }
    },
    { immediate: true }
  )

  watch(palette, (nextPalette) => {
    const token = ++motionToken
    transition?.skipTransition()
    themeAnimation?.cancel()
    themeAnimation = null
    if (!options.visible.value || reducedMotion.value === 'reduce' || !themeMotionSupported) {
      document.documentElement.classList.remove('zf-audio-theme-transition')
      displayedPalette.value = nextPalette
      return
    }
    document.documentElement.classList.add('zf-audio-theme-transition')
    const duration = options.expanded.value ? 640 : 560
    transition = document.startViewTransition(async () => {
      displayedPalette.value = nextPalette
      await nextTick()
    })
    void transition.ready
      .then(() => {
        if (token !== motionToken) return
        themeAnimation = document.documentElement.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration,
          easing: 'cubic-bezier(.22,1,.36,1)',
          fill: 'both',
          pseudoElement: '::view-transition-new(zf-audio-surface)',
        })
      })
      .catch((error: unknown) => {
        if (token !== motionToken || (error instanceof DOMException && error.name === 'AbortError'))
          return
        console.error('[AudioAppearance] theme transition failed', error)
      })
    void transition.finished.finally(() => {
      if (token !== motionToken) return
      transition = null
      themeAnimation?.cancel()
      themeAnimation = null
      document.documentElement.classList.remove('zf-audio-theme-transition')
    })
  })

  watch([options.visible, options.expanded, reducedMotion], () => {
    ++motionToken
    transition?.skipTransition()
    transition = null
    themeAnimation?.cancel()
    themeAnimation = null
    document.documentElement.classList.remove('zf-audio-theme-transition')
    displayedPalette.value = palette.value
  })

  onScopeDispose(() => {
    ++paletteToken
    ++motionToken
    transition?.skipTransition()
    themeAnimation?.cancel()
    document.documentElement.classList.remove('zf-audio-theme-transition')
    unregister.forEach((stop) => stop())
  })

  return {
    themeMode,
    recordStyle,
    variables,
    reducedMotion,
    themeMotionSupported,
    paletteError,
    paletteLoading,
  }
}
