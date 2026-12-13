import { computed, effectScope, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { useStorage } from '@vueuse/core'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import useStorageConfigStore from '~/stores/storage-config'
import { isMobile } from '~/utils'
import { getToken } from '~/utils/auth'

export type TreeNames = 'fit' | 'full'

export default function useFileTreePreferences(drawer = isMobile) {
  const config = useStorageConfigStore()
  const account = computed(() => {
    if (config.loginInfo.isLogin === null && getToken()) return null
    return config.loginInfo.isLogin ? `user:${config.loginInfo.username}` : 'guest'
  })
  const prefs = shallowRef({ names: ref<TreeNames>('fit'), desktop: ref(true), mobile: ref(false) })
  watch(
    account,
    (scope, _, cleanup) => {
      if (scope === null) return
      const effects = effectScope()
      effects.run(() => {
        function preference<T extends boolean | string>(key: string, initial: T) {
          const value = useStorage<T>(`${key}:${scope}`, initial, localStorage, { flush: 'sync' })
          if (scope !== 'guest') {
            const unregister = registerUserPreference({
              key,
              ref: value,
              uploadInitial: false,
              debounceSave: false,
            })
            onScopeDispose(unregister)
          }
          return value
        }
        prefs.value = {
          names: preference<TreeNames>('zfile-file-tree-names', 'fit'),
          desktop: preference('zfile-file-tree-desktop-open', true),
          mobile: preference('zfile-file-tree-mobile-open', false),
        }
      })
      cleanup(() => effects.stop())
    },
    { immediate: true, flush: 'sync' }
  )
  const names = computed({
    get: () => prefs.value.names.value,
    set: (v: TreeNames) => {
      prefs.value.names.value = v
    },
  })
  const device = computed(() => (drawer.value ? prefs.value.mobile : prefs.value.desktop))
  const open = computed({
    get: () => account.value !== null && device.value.value,
    set: (v: boolean) => {
      device.value.value = v
    },
  })
  return { names, open, account }
}
