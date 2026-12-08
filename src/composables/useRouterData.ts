import type { Router, RouteLocationNormalizedLoaded } from 'vue-router'
import useStorageConfigStore from '~/stores/storage-config'

const routerRef = ref<Router | null>(null)
const routeRef = ref<RouteLocationNormalizedLoaded | null>(null)

export default function useRouterData(
  initRouter?: Router,
  initRoute?: RouteLocationNormalizedLoaded
) {
  const storageConfigStore = useStorageConfigStore()

  if (initRouter && !routerRef.value) {
    routerRef.value = initRouter
  }

  if (initRoute && !routeRef.value) {
    routeRef.value = initRoute
  }

  const storageKey = computed(() => {
    const routeStorageKey = routeRef.value?.params.storageKey as string | undefined
    if (routeStorageKey) {
      return routeStorageKey
    }

    const routeShareKey = routeRef.value?.params.shareKey as string | undefined
    if (!routeShareKey) {
      return undefined
    }

    if (storageConfigStore.shareRuntime.shareKey !== routeShareKey) {
      return undefined
    }

    return storageConfigStore.shareRuntime.storageKey || undefined
  })

  const currentPath = computed(() => {
    const fp = routeRef.value?.params.fullpath
    if (fp) {
      return '/' + (fp as string[]).join('/')
    } else {
      return '/'
    }
  })

  const fullpath = computed(() => {
    return routeRef.value?.params.fullpath as string[] | undefined
  })

  return {
    routeRef,
    routerRef,
    storageKey,
    currentPath,
    fullpath,
  }
}
