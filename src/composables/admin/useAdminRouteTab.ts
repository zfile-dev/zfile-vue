import { computed, watch } from 'vue'
import { useRoute, useRouter, type LocationQueryValue } from 'vue-router'

interface TabItem {
  name: string
}

interface UseAdminRouteTabOptions {
  queryKey?: string
  aliases?: Record<string, string>
}

type RouteTabValue = LocationQueryValue | LocationQueryValue[] | undefined

const normalizeQueryValue = (value: RouteTabValue) => {
  return Array.isArray(value) ? value[0] : value
}

export default function useAdminRouteTab(tabs: TabItem[], options: UseAdminRouteTabOptions = {}) {
  const route = useRoute()
  const router = useRouter()
  const queryKey = options.queryKey ?? 'tab'
  const defaultTab = tabs[0]?.name ?? ''
  const tabNameSet = new Set(tabs.map((tab) => tab.name))

  const getRouteTabName = (value: RouteTabValue) => {
    const raw = normalizeQueryValue(value)
    const tab = (typeof raw === 'string' && options.aliases?.[raw]) || raw
    return typeof tab === 'string' && tabNameSet.has(tab) ? tab : defaultTab
  }

  const syncRouteTab = (value: RouteTabValue) => {
    const nextTab = getRouteTabName(value)
    const currentQueryTab = normalizeQueryValue(route.query[queryKey])

    if ((nextTab === defaultTab && currentQueryTab == null) || currentQueryTab === nextTab) {
      return
    }

    const nextQuery = { ...route.query }
    if (nextTab === defaultTab) {
      delete nextQuery[queryKey]
    } else {
      nextQuery[queryKey] = nextTab
    }

    router.replace({ query: nextQuery })
  }

  const activeTab = computed({
    get: () => getRouteTabName(route.query[queryKey]),
    set: (value: string) => {
      if (!defaultTab) {
        return
      }
      syncRouteTab(value)
    },
  })

  watch(
    () => route.query[queryKey],
    (value) => {
      const rawTab = normalizeQueryValue(value)
      if (rawTab == null) {
        return
      }

      const normalizedTab = getRouteTabName(rawTab)
      if (rawTab === normalizedTab) {
        return
      }

      syncRouteTab(rawTab)
    },
    { immediate: true }
  )

  return {
    activeTab,
  }
}
