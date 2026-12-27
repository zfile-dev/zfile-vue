import { computed, inject, nextTick, provide, ref, watch, type InjectionKey, type Ref } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import useAudioAppearance from '~/composables/audio/useAudioAppearance'
import useStableCoverUrl from '~/composables/audio/useStableCoverUrl'
import useAudioPlayerStore from '~/stores/audio-player'
import { formatPathForDisplay } from '~/utils/models/path'

const presentationKey: InjectionKey<ReturnType<typeof provideAudioPresentation>> =
  Symbol('audio-presentation')

export function provideAudioPresentation(options: {
  standalone?: boolean
  playlistPath: Ref<string>
  closing: Ref<boolean>
  play: () => void
  togglePlay: () => void
  seek: (_time: number) => void
  close: () => void
}) {
  const store = useAudioPlayerStore()
  const isMobileLayout = useMediaQuery('(max-width: 700px)')
  const expanded = ref(false)
  const queueOpen = ref(false)
  const appearanceOpen = ref(false)
  const dockRef = ref<HTMLElement | null>(null)
  const surfaceRef = ref<HTMLElement | null>(null)
  const lyricsRef = ref<HTMLElement | null>(null)
  const lyricsFocusRequested = ref(false)
  const queueTriggerRef = ref<HTMLButtonElement | null>(null)
  const appearanceTriggerRef = ref<HTMLButtonElement | null>(null)
  const visible = computed(() => store.hasPlaylist && !options.closing.value)
  const { stableCoverUrl } = useStableCoverUrl()
  const appearance = useAudioAppearance({ cover: stableCoverUrl, expanded, visible })
  const title = computed(() => store.currentMetadata?.title || store.currentTrack?.name || '')
  const playlistName = computed(() => formatPathForDisplay(options.playlistPath.value))
  const modeLabel = computed(
    () => ({ sequential: '顺序播放', single: '单曲循环', random: '随机播放' })[store.playMode]
  )
  const speeds = [1, 1.25, 1.5, 2, 0.75]

  function cycleSpeed() {
    store.setPlaybackRate(speeds[(speeds.indexOf(store.playbackRate) + 1) % speeds.length])
  }
  function minimize() {
    if (options.standalone) return options.close()
    queueOpen.value = false
    appearanceOpen.value = false
    expanded.value = false
    void nextTick(() => dockRef.value?.focus({ preventScroll: true }))
  }
  function expand() {
    lyricsFocusRequested.value = false
    queueOpen.value = false
    appearanceOpen.value = false
    expanded.value = true
    void nextTick(() => surfaceRef.value?.focus({ preventScroll: true }))
  }
  function showLyrics() {
    expand()
    lyricsFocusRequested.value = true
    void nextTick(() => {
      if (!lyricsRef.value) return
      lyricsRef.value.focus({ preventScroll: true })
      lyricsFocusRequested.value = false
    })
  }
  function toggleQueue() {
    appearanceOpen.value = false
    queueOpen.value = !queueOpen.value
  }
  function toggleAppearance() {
    queueOpen.value = false
    appearanceOpen.value = !appearanceOpen.value
  }
  function closeQueue() {
    queueOpen.value = false
    void nextTick(() => queueTriggerRef.value?.focus({ preventScroll: true }))
  }
  function closeAppearance() {
    appearanceOpen.value = false
    void nextTick(() => appearanceTriggerRef.value?.focus({ preventScroll: true }))
  }
  function escape() {
    if (appearanceOpen.value) closeAppearance()
    else if (queueOpen.value) closeQueue()
    else options.close()
  }
  useDialogBackClose({
    visible: () => !options.standalone && expanded.value && visible.value,
    close: minimize,
  })
  useDialogBackClose({
    visible: () => appearanceOpen.value && visible.value,
    close: closeAppearance,
  })
  useDialogBackClose({
    visible: () => queueOpen.value && !expanded.value && visible.value,
    close: closeQueue,
  })
  useModalLayerRegistration(() => !options.standalone && expanded.value && visible.value, {
    source: 'audio-player',
    onEscape: escape,
  })
  useModalLayerRegistration(() => appearanceOpen.value && visible.value, {
    source: 'audio-appearance',
    blocksFileInteraction: false,
    blocksUpload: false,
    onEscape: closeAppearance,
  })
  useModalLayerRegistration(
    () =>
      queueOpen.value &&
      (!expanded.value || (!!options.standalone && !isMobileLayout.value)) &&
      visible.value,
    {
      source: 'audio-queue',
      blocksFileInteraction: false,
      blocksUpload: false,
      onEscape: closeQueue,
    }
  )
  watch(
    () => store.hasPlaylist,
    (hasPlaylist) => {
      expanded.value = hasPlaylist
      queueOpen.value = false
      appearanceOpen.value = false
    }
  )
  const state = {
    store,
    ...options,
    ...appearance,
    visible,
    isMobileLayout,
    expanded,
    queueOpen,
    appearanceOpen,
    dockRef,
    surfaceRef,
    lyricsRef,
    lyricsFocusRequested,
    queueTriggerRef,
    appearanceTriggerRef,
    title,
    playlistName,
    modeLabel,
    cycleSpeed,
    minimize,
    expand,
    showLyrics,
    toggleQueue,
    toggleAppearance,
    closeQueue,
    closeAppearance,
    escape,
  }
  provide(presentationKey, state)
  return state
}

export function useAudioPresentation() {
  const state = inject(presentationKey)
  if (!state) throw new Error('音乐播放器展示状态未初始化')
  return state
}
