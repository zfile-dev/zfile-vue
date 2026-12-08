import { createGlobalState, useStorage } from '@vueuse/core'
import { DIALOG_FULLSCREEN_KEY } from '~/api/home/user-preference'
import { useAccountOrGuestPreference } from '~/composables/user-preference/useUserPreferenceSync'

export const useDialogFullscreen = createGlobalState(() => {
  const guest = useStorage(DIALOG_FULLSCREEN_KEY, false, undefined, {
    writeDefaults: false,
    flush: 'sync',
    serializer: {
      read(raw) {
        const value: unknown = JSON.parse(raw)
        if (typeof value === 'boolean') return value
        if (!value || typeof value !== 'object' || Array.isArray(value)) return false
        const flags = Object.values(value)
        return flags.length > 0 && flags.every((flag) => flag === true)
      },
      write: String,
    },
  })
  return useAccountOrGuestPreference<boolean>(DIALOG_FULLSCREEN_KEY, guest, false)
})
