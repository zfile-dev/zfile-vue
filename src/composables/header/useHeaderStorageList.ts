import { createMountTree, mountHref } from '~/utils/storage-mounts'
import { getSourceListReq } from '~/api/home/home'
import MessageBox from '~/components/messageBox/messageBox'
import useFileLoading from '~/composables/file/useFileLoading'
import useFileDataStore from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'
import useRouterData from '~/composables/useRouterData'
import useFileViewError from '~/composables/file/useFileViewError'
import { isFileHomeRoute, shouldShowStorageRoot } from '~/utils/root-view'

interface StorageListItem {
  id?: string | number | null
  key: string
  name: string
  mountPath?: string | null
  type: {
    description: string
    key: string
  }
  [key: string]: unknown
}

interface SourceListResponse {
  data?: StorageListItem[]
}

const { loading } = useFileLoading()
const fileDataStore = useFileDataStore()
const storageConfigStore = useStorageConfigStore()
const { routerRef, fullpath, storageKey, routeRef } = useRouterData()
const { errorState, setError, clearError } = useFileViewError()

const storageList = ref<StorageListItem[]>([])
const currentStorageKey = ref<string>('')
const storageListLoaded = ref(false)
const mountTree = computed(() => createMountTree(storageList.value))
const virtualPath = computed(() => {
  const path = routeRef.value?.query?.mount
  if (storageKey.value || typeof path !== 'string') return '/'
  const node = mountTree.value.nodes.get(path)
  return node && !node.key ? path : '/'
})
const storageListAsFileList = computed(() => {
  const path = virtualPath.value
  const tree = mountTree.value
  const rows = tree.rows(path)
  if (path !== '/') rows.unshift(tree.back(path))
  return rows
})

let initialized = false

export default function useHeaderStorageList() {
  const toast = useToast()
  const showStorageRoot = () =>
    mountTree.value.enabled ||
    shouldShowStorageRoot(storageConfigStore.globalConfig.rootViewMode, storageList.value.length)

  const loadStorageSourceList = async () => {
    storageListLoaded.value = false
    try {
      const response = (await getSourceListReq()) as SourceListResponse
      storageList.value = response.data || []
      storageListLoaded.value = true

      // 存储源请求完成时用户可能已离开文件页，过期响应不能再触发首页重定向。
      if (!isFileHomeRoute(routeRef.value)) {
        return response
      }

      if (storageList.value.length === 0) {
        const isBasicUser =
          storageConfigStore.loginInfo.isLogin && !storageConfigStore.loginInfo.isAdmin
        const isAdmin = storageConfigStore.loginInfo.isLogin && storageConfigStore.loginInfo.isAdmin

        currentStorageKey.value = ''
        fileDataStore.updateFileList([])
        loading.value = false

        console.warn('[存储源列表] 当前用户无可用存储源', {
          path: routeRef.value?.fullPath || routeRef.value?.path,
          isLogin: storageConfigStore.loginInfo.isLogin,
          isAdmin: storageConfigStore.loginInfo.isAdmin,
        })

        if (isBasicUser) {
          toast.warning('您当前没有可用存储源，请联系管理员为当前用户添加存储源权限')
        } else if (isAdmin) {
          void MessageBox.confirm('当前无可用存储源，是否前往后台添加存储源？', '暂无可用存储源', {
            confirmButtonText: '前往添加',
            cancelButtonText: '取消',
            type: 'info',
          }).then(() => {
            routerRef.value?.push('/admin/storage-list')
          })
        }
        return response
      }

      rootPathAction(showStorageRoot())
      return response
    } catch (error) {
      storageListLoaded.value = true
      loading.value = false
      console.error('[存储源列表] 加载失败', error)
      return undefined
    }
  }

  const rootPathAction = (showStorageRoot: boolean) => {
    if (!isFileHomeRoute(routeRef.value)) {
      return
    }
    if (storageKey.value) {
      const storageByKey = findStorageByKey(storageKey.value)

      if (storageByKey) {
        currentStorageKey.value = storageKey.value
        if (errorState.value?.mode === 'storage-invalid') {
          clearError()
        }
      } else if (storageListLoaded.value) {
        showInvalidStorageError(storageKey.value)
      }
      // 列表尚未加载完成时不立即下结论，loadStorageSourceList 完成后会再次触发 rootPathAction 做最终判定
    } else {
      const requested = routeRef.value?.query?.mount
      const entry = mountTree.value.nodes.get(virtualPath.value)
      if (entry?.folder && storageListLoaded.value) {
        void routerRef.value?.replace(mountHref(entry))
        return
      }
      if (virtualPath.value === '/' && storageListLoaded.value) {
        const tree = mountTree.value
        const target = typeof requested === 'string' ? tree.resolve(requested) : undefined
        if (target || tree.home) {
          void routerRef.value?.replace(target || '/' + tree.home)
          return
        }
      }
      if (showStorageRoot) {
        storageConfigStore.invalidateFolderConfig()
        fileDataStore.updateCacheInfo(null)
        fileDataStore.updateFileList(storageListAsFileList.value)
        document.title =
          storageConfigStore.globalConfig.siteName +
          ' | ' +
          (mountTree.value.nodes.get(virtualPath.value)?.name || '首页')
        loading.value = false
        clearError()
      } else {
        routerToFirstStorage()
      }
    }
    refreshCurrentStorageSource()
  }

  const showInvalidStorageError = (invalidKey: string) => {
    fileDataStore.updateFileList([])
    loading.value = false
    currentStorageKey.value = ''

    const goHome = () => {
      clearError()
      if (showStorageRoot()) {
        fileDataStore.updateFileList(storageListAsFileList.value)
        document.title =
          storageConfigStore.globalConfig.siteName +
          ' | ' +
          (mountTree.value.nodes.get(virtualPath.value)?.name || '首页')
        loading.value = false
        routerRef.value?.push('/')
      } else {
        const first = storageList.value[0]
        if (first?.key) {
          currentStorageKey.value = first.key
          routerRef.value?.push('/' + first.key)
        } else {
          routerRef.value?.push('/')
        }
      }
    }

    const switchToFirst = () => {
      const first = storageList.value[0]
      if (!first?.key) return
      clearError()
      currentStorageKey.value = first.key
      routerRef.value?.push('/' + first.key)
    }

    const switchMenu = storageList.value
      .filter((item) => Boolean(item.key))
      .map((item) => ({
        label: item.name || item.key,
        handler: () => {
          clearError()
          currentStorageKey.value = item.key
          routerRef.value?.push('/' + item.key)
        },
      }))

    const actions = []
    if (showStorageRoot() || storageList.value.length > 1) {
      actions.push({
        label: '返回首页',
        variant: 'default' as const,
        handler: goHome,
      })
    } else {
      actions.push({
        label: '返回首页',
        variant: 'default' as const,
        handler: goHome,
      })
    }

    if (switchMenu.length > 1) {
      actions.unshift({
        label: '选择可用存储源',
        variant: 'primary' as const,
        menu: switchMenu,
      })
    } else if (switchMenu.length === 1) {
      actions.unshift({
        label: `前往 ${switchMenu[0].label}`,
        variant: 'primary' as const,
        handler: switchToFirst,
      })
    }

    setError({
      mode: 'storage-invalid',
      icon: 'storage',
      title: '存储源不存在或您无权访问',
      description: `链接 "/${invalidKey}" 指向的存储源未在您的可用列表中，请确认地址或选择下方的存储源。`,
      actions,
    })
  }

  const refreshCurrentStorageSource = () => {
    storageList.value.some((item) => {
      if (item.key === currentStorageKey.value) {
        fileDataStore.updateCurrentStorageSource(item)
        return true
      }
      return false
    })
  }

  if (!initialized) {
    watch(
      () => currentStorageKey.value,
      (newVal) => {
        if (!newVal) {
          return
        }

        // 仅用于初始化同步下拉框选中状态：当前路由已在该存储源下，不需要重复跳转，也不应清空目录文档
        if (storageKey.value === newVal) {
          refreshCurrentStorageSource()
          return
        }

        ;(storageConfigStore.folderConfig as { readmeText: string | null }).readmeText = ''
        if (import.meta.env.DEV) {
          console.debug('[目录文档] 清空 readmeText（切换存储源）', {
            from: 'useHeaderStorageList',
            newVal,
            storageKey: storageKey.value,
            fullpath: fullpath.value,
          })
        }
        routerRef.value?.push('/' + newVal)
        refreshCurrentStorageSource()
      }
    )

    // 独立页面和根首页都没有 storageKey，需同时监听路由场景才能恢复首页列表或执行首存储源跳转。
    watch(
      () => [isFileHomeRoute(routeRef.value), storageKey.value, routeRef.value?.query?.mount],
      () => {
        rootPathAction(showStorageRoot())
      }
    )
    initialized = true
  }

  const routerToFirstStorage = () => {
    if (storageList.value.length > 0) {
      const firstStorageKey = storageList.value[0]?.key
      if (!firstStorageKey) {
        return
      }
      currentStorageKey.value = firstStorageKey
      routerRef.value?.push('/' + firstStorageKey)
    }
  }

  const findStorageByKey = (key: string | undefined) => {
    return storageList.value.find((item) => item.key == key)
  }

  return {
    loadStorageSourceList,
    storageList,
    storageListLoaded,
    findStorageByKey,
    currentStorageKey,
    storageListAsFileList,
    mountTree,
    virtualPath,
  }
}
