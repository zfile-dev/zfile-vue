import { useDebounceFn } from '@vueuse/core'
import { computed, shallowReactive, shallowRef, type WatchStopHandle } from 'vue'
import {
  batchSaveUserPreferencesReq,
  listUserPreferencesReq,
  type UserPreferenceMap,
  type UserPreferenceValue,
} from '~/api/home/user-preference'
import { getToken, getTokenChangeEvent, getTokenKey } from '~/utils/auth'

interface RegisterPreferenceOptions<T> {
  key: string
  ref: Ref<T>
  uploadInitial?: boolean
  immediateUpload?: boolean
  debounceSave?: boolean
  preferLocal?: boolean
}

interface PreferenceEntry<T = UserPreferenceValue> {
  key: string
  ref: Ref<T>
  stop?: WatchStopHandle
  uploadInitial: boolean
  preferLocal: boolean
}

const entries = new Map<string, PreferenceEntry>()
let pendingSavePreferences: UserPreferenceMap = {}
const USER_PREFERENCE_WRITE_LOCK = 'zfile-user-preference-write'
const remotePreferences = shallowReactive<UserPreferenceMap>({})
let started = false
const activeToken = shallowRef<string | null>(null)
let loading = false
let loaded = false
let applyingRemote = false

const isBrowser = () => typeof window !== 'undefined'

const saveUserPreferences = (preferences: UserPreferenceMap) => {
  const token = getToken()
  const save = () =>
    token && token === getToken() ? batchSaveUserPreferencesReq(preferences) : Promise.resolve()
  if (!isBrowser() || typeof navigator.locks?.request !== 'function') {
    return save()
  }
  return navigator.locks.request(USER_PREFERENCE_WRITE_LOCK, save)
}

const flushPendingPreferences = () => {
  if (!getToken()) {
    return
  }
  const preferences = { ...pendingSavePreferences }
  Object.keys(pendingSavePreferences).forEach((key) => {
    delete pendingSavePreferences[key]
  })
  if (Object.keys(preferences).length === 0) {
    return
  }
  saveUserPreferences(preferences).catch((error) => {
    console.warn('[user-preference] save failed', {
      keys: Object.keys(preferences),
      error,
    })
  })
}
const flushSavePreferences = useDebounceFn(flushPendingPreferences, 500)

const queueSavePreference = (key: string, value: UserPreferenceValue, debounce = true) => {
  if (!getToken()) return
  remotePreferences[key] = value
  pendingSavePreferences[key] = value
  if (!started) return
  if (debounce) flushSavePreferences()
  else flushPendingPreferences()
}

const hasRemotePreference = (key: string) =>
  Object.prototype.hasOwnProperty.call(remotePreferences, key)

const shouldUploadLocalPreference = (entry: PreferenceEntry) =>
  entry.uploadInitial &&
  (!hasRemotePreference(entry.key) ||
    (entry.preferLocal && entry.ref.value !== remotePreferences[entry.key]))

const applyRemotePreferences = (preferences: UserPreferenceMap) => {
  applyingRemote = true
  try {
    Object.entries(preferences).forEach(([key, value]) => {
      const entry = entries.get(key)
      if (entry && !entry.preferLocal) {
        entry.ref.value = value
      }
    })
  } finally {
    nextTick(() => {
      applyingRemote = false
    })
  }
}

const uploadInitialPreferences = () => {
  const preferences: UserPreferenceMap = {}
  entries.forEach((entry, key) => {
    if (shouldUploadLocalPreference(entry)) preferences[key] = entry.ref.value
  })
  if (Object.keys(preferences).length === 0) {
    return
  }
  Object.assign(remotePreferences, preferences)
  saveUserPreferences(preferences).catch((error) => {
    console.warn('[user-preference] initial upload failed', error)
  })
}

const loadRemotePreferences = () => {
  if (!started || loading || loaded || !getToken()) {
    return
  }
  const token = getToken()
  loading = true
  listUserPreferencesReq()
    .then((res) => {
      if (token !== getToken()) return
      Object.assign(remotePreferences, { ...res.data, ...remotePreferences })
      if (Object.keys(remotePreferences).length > 0) {
        applyRemotePreferences(remotePreferences)
      }
      uploadInitialPreferences()
      loaded = true
    })
    .catch((error) => {
      console.warn('[user-preference] load failed', error)
    })
    .finally(() => {
      if (token === getToken()) loading = false
    })
}

const changeSession = () => {
  const token = getToken()
  if (activeToken.value === token) return
  loaded = false
  loading = false
  pendingSavePreferences = {}
  for (const key of Object.keys(remotePreferences)) delete remotePreferences[key]
  activeToken.value = token
  loadRemotePreferences()
}

if (isBrowser()) {
  changeSession()
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === getTokenKey()) changeSession()
  })
  window.addEventListener(getTokenChangeEvent(), changeSession)
}

export const startUserPreferenceSync = () => {
  if (!isBrowser() || started) return
  started = true
  loadRemotePreferences()
  flushPendingPreferences()
}

export const useAccountOrGuestPreference = <T>(key: string, guest: Ref<T>, initial: T) =>
  computed({
    get: () =>
      activeToken.value ? ((remotePreferences[key] as T | undefined) ?? initial) : guest.value,
    set: (value: T) => {
      changeSession()
      if (activeToken.value) queueSavePreference(key, value, false)
      else guest.value = value
    },
  })

export const registerUserPreference = <T>(options: RegisterPreferenceOptions<T>) => {
  const { key, ref, immediateUpload = true, uploadInitial = true, preferLocal = false } = options
  const exists = entries.get(key)
  if (exists?.stop) {
    exists.stop()
  }

  const entry: PreferenceEntry<T> = {
    key,
    ref,
    uploadInitial,
    preferLocal,
  }

  entry.stop = watch(
    ref,
    (value) => {
      if (!started || (applyingRemote && !preferLocal) || !immediateUpload) {
        return
      }
      queueSavePreference(key, value, options.debounceSave)
    },
    {
      deep: true,
    }
  )

  entries.set(key, entry as PreferenceEntry)

  if (started && loaded && immediateUpload) {
    if (!preferLocal && hasRemotePreference(key)) {
      applyingRemote = true
      ref.value = remotePreferences[key] as T
      nextTick(() => {
        applyingRemote = false
      })
    } else if (shouldUploadLocalPreference(entry)) {
      queueSavePreference(key, ref.value)
    }
  }
  if (started && !loaded) {
    loadRemotePreferences()
  }

  return () => {
    entry.stop?.()
    if (entries.get(key) === entry) {
      entries.delete(key)
    }
  }
}
