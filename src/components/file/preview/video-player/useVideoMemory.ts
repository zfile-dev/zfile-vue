import { computed, ref, toRef, watch, type Ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

const initial = { speed: 1, volume: 0.7, auto: false, next: false }
type Values = typeof initial
export type VideoSetting = keyof Values
export type MemoryScope = 'once' | 'file' | 'browser' | 'account'
export type VideoScopes = Record<VideoSetting, MemoryScope>
export const videoSettings = Object.keys(initial) as VideoSetting[]
const accountDefaults: VideoScopes = {
  speed: 'once',
  volume: 'browser',
  auto: 'account',
  next: 'account',
}
const guestDefaults: VideoScopes = { ...accountDefaults, auto: 'browser', next: 'browser' }
const autoKey = 'zfile-video-auto-player'
const nextKey = 'zfile-video-auto-player-next'

export function useVideoMemory(username: Ref<string | null>) {
  const legacyAuto = useStorage(autoKey, false, undefined, { writeDefaults: false })
  const legacyNext = useStorage(nextKey, false, undefined, { writeDefaults: false })
  const legacyArt = useStorage<{ volume?: number }>('artplayer_settings', {}, undefined, {
    writeDefaults: false,
  })
  const browser = useStorage<Values>('zfile-video-browser-values', {
    ...initial,
    volume: legacyArt.value.volume ?? initial.volume,
    auto: legacyAuto.value,
    next: legacyNext.value,
  })
  const guestScopes = useStorage<VideoScopes>('zfile-video-guest-scopes', { ...guestDefaults })
  const accountScopes = ref<VideoScopes>({ ...accountDefaults })
  const account = ref<Values>({ ...initial })
  const file = ref<string | null>(null)
  const files = useStorage<Record<string, Partial<Values>>>('zfile-video-file-values', {})
  const session = ref<Values>({ ...initial })
  const defaults = computed(() => (username.value === null ? guestDefaults : accountDefaults))
  const scopes = computed(() => ({
    ...defaults.value,
    ...(username.value === null ? guestScopes.value : accountScopes.value),
  }))

  watch(
    username,
    (user, _, cleanup) => {
      if (user === null) return
      accountScopes.value = { ...accountDefaults }
      account.value = { ...initial, auto: legacyAuto.value, next: legacyNext.value }
      const unregister = [
        registerUserPreference({ key: 'zfile-video-memory-scopes', ref: accountScopes }),
        ...videoSettings.map((key) =>
          registerUserPreference({
            key: {
              speed: 'zfile-video-speed',
              volume: 'zfile-video-volume',
              auto: autoKey,
              next: nextKey,
            }[key],
            ref: toRef(account.value, key),
            uploadInitial: key === 'auto' || key === 'next',
          })
        ),
      ]
      cleanup(() => unregister.forEach((stop) => stop()))
    },
    { immediate: true, flush: 'sync' }
  )

  function open(id: string | null) {
    file.value = id
    session.value = { ...initial }
  }
  function get<K extends VideoSetting>(key: K): Values[K] {
    switch (scopes.value[key]) {
      case 'account':
        return account.value[key]
      case 'browser':
        return browser.value[key]
      case 'file':
        return file.value === null
          ? session.value[key]
          : (files.value[file.value]?.[key] ?? initial[key])
      case 'once':
        return session.value[key]
    }
  }
  function set<K extends VideoSetting>(key: K, value: Values[K]) {
    switch (scopes.value[key]) {
      case 'account':
        account.value[key] = value
        break
      case 'browser':
        browser.value[key] = value
        break
      case 'file':
        if (file.value !== null) {
          const entry = (files.value[file.value] ??= {})
          entry[key] = value
        } else session.value[key] = value
        break
      case 'once':
        session.value[key] = value
        break
    }
  }
  function setScope(key: VideoSetting, scope: MemoryScope) {
    if (
      scopes.value[key] === scope ||
      (scope === 'account' && username.value === null) ||
      (scope === 'file' && file.value === null)
    )
      return
    const current = get(key)
    replaceScopes({ ...scopes.value, [key]: scope })
    set(key, current)
  }
  function replaceScopes(scopes: VideoScopes) {
    if (username.value === null) guestScopes.value = { ...scopes }
    else accountScopes.value = { ...scopes }
  }
  function setting<K extends VideoSetting>(key: K) {
    return computed({ get: () => get(key), set: (v: Values[K]) => set(key, v) })
  }
  return {
    scopes,
    defaults,
    file,
    open,
    setScope,
    replaceScopes,
    speed: setting('speed'),
    volume: setting('volume'),
    auto: setting('auto'),
    next: setting('next'),
  }
}
export type VideoMemory = ReturnType<typeof useVideoMemory>
