import { concatPathAndEncodeAll, buildShareBasePath } from '~/utils'
import useHeaderStorageList from './useHeaderStorageList'
import useStorageConfigStore from '~/stores/storage-config'
import useRouterData from '~/composables/useRouterData'
import { shouldShowStorageRoot } from '~/utils/root-view'
import { normalizeRouteValue } from '~/utils/route-value'
import type { BreadcrumbItem } from '~/types/breadcrumb'

interface HeaderStorageItem {
  key: string
  name: string
}

const storageConfigStore = useStorageConfigStore()
const { fullpath, storageKey, routeRef } = useRouterData()

const breadcrumbData = ref<BreadcrumbItem[]>([])

const rootPath = computed(() => {
  const { storageList } = useHeaderStorageList()
  const showStorageRoot = shouldShowStorageRoot(
    storageConfigStore.globalConfig.rootViewMode,
    storageList.value.length
  )
  return '/' + (showStorageRoot ? '' : storageKey.value || '')
})

const buildBreadcrumbData = () => {
  const { storageList } = useHeaderStorageList()
  const showStorageRoot = shouldShowStorageRoot(
    storageConfigStore.globalConfig.rootViewMode,
    storageList.value.length
  )
  const shareKey = normalizeRouteValue(routeRef.value?.params?.shareKey, '')
  if (shareKey) {
    const pwd = normalizeRouteValue(routeRef.value?.query?.pwd, '')
    const curPath = normalizeRouteValue(routeRef.value?.query?.path, '/') || '/'
    const base = buildShareBasePath(shareKey)
    const passwordQuery = pwd ? `pwd=${encodeURIComponent(pwd)}` : ''

    const items: BreadcrumbItem[] = []
    items.push({
      name: '分享',
      href: passwordQuery ? `${base}?${passwordQuery}` : base,
      disable: false,
    })

    if (curPath !== '/') {
      let acc = ''
      curPath
        .split('/')
        .filter(Boolean)
        .forEach((part, index, arr) => {
          acc += '/' + part
          items.push({
            name: part,
            href: `${base}?${passwordQuery ? `${passwordQuery}&` : ''}path=${encodeURIComponent(acc)}`,
            disable: index === arr.length - 1,
          })
        })
    }

    breadcrumbData.value = items
  } else {
    if (!showStorageRoot && !storageKey.value) {
      breadcrumbData.value = []
      return
    }
    breadcrumbData.value = [
      {
        name: storageConfigStore.globalConfig.siteHomeName || '首页',
        href: rootPath.value,
        disable: false,
      },
    ]

    if (showStorageRoot) {
      const { findStorageByKey } = useHeaderStorageList() as {
        findStorageByKey: (_key: string | undefined) => HeaderStorageItem | undefined
      }
      const storageByKey = findStorageByKey(storageKey.value)
      if (storageByKey) {
        breadcrumbData.value.push({
          name: storageByKey.name,
          href: concatPathAndEncodeAll('/', storageByKey.key),
        })
      }
    }

    if (fullpath.value) {
      fullpath.value.forEach((item, index, arr) => {
        if (item) {
          const breadcrumbItem: BreadcrumbItem = {
            name: item,
            href: concatPathAndEncodeAll('/', storageKey.value, arr.slice(0, index + 1).join('/')),
            disable: index === arr.length - 1,
          }
          breadcrumbData.value.push(breadcrumbItem)
        }
      })
    }
  }
}

// 面包屑监听需要跨布局存活，FileHeader 卸载后仍要响应路由变化。
const breadcrumbScope = effectScope(true)
breadcrumbScope.run(() => {
  watch(
    () => fullpath.value,
    () => buildBreadcrumbData()
  )
  watch(
    () => storageKey.value,
    () => buildBreadcrumbData()
  )

  watch(
    () => [
      routeRef.value?.params?.shareKey,
      routeRef.value?.query?.path,
      routeRef.value?.query?.pwd,
    ],
    () => buildBreadcrumbData(),
    { deep: true }
  )
})

// dev HMR 热更新会重新执行本模块，旧 scope 需显式停止，避免 watcher 累积重复触发
if (import.meta.hot) {
  import.meta.hot.dispose(() => breadcrumbScope.stop())
}

export default function useBreadcrumb() {
  return {
    rootPath,
    breadcrumbData,
    buildBreadcrumbData,
  }
}
