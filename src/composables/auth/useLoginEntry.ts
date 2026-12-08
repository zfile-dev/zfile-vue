import { validateLoginEntryReq } from '~/api/home/user'
import type { RouteLocationNormalizedLoaded, Router } from 'vue-router'

export default function useLoginEntry(route: RouteLocationNormalizedLoaded, router: Router) {
  const loginEntry = ref('')

  const refreshLoginEntry = () => {
    const entryParam = route.params.entry
    loginEntry.value = typeof entryParam === 'string' ? entryParam.trim() : ''
  }

  const validateCurrentLoginEntry = async () => {
    refreshLoginEntry()
    try {
      await validateLoginEntryReq(loginEntry.value)
      return true
    } catch {
      router.replace('/')
      return false
    }
  }

  return {
    loginEntry,
    validateCurrentLoginEntry,
  }
}
