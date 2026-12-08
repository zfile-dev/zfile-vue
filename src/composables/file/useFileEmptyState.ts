import type { FileEmptyAction } from '~/components/file/view/FileEmptyState.vue'
import type { ZIllustrationName } from '~/types/illustration'
import useFileData from '~/composables/file/useFileData'
import useFileLoading from '~/composables/file/useFileLoading'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import useFileSearch from '~/composables/file/useFileSearch'
import useRouterData from '~/composables/useRouterData'
import { fileSearchScopes } from '~/utils/file-search-scope'
import { normalizeRouteValue } from '~/utils/route-value'
import useStorageConfigStore from '~/stores/storage-config'

interface UseFileEmptyStateOptions {
  shareMode: boolean
}

const CLEAR_SEARCH_ACTION: FileEmptyAction = {
  key: 'clear-search',
  label: '退出搜索',
  icon: 'close',
  ghost: true,
}

const ADD_STORAGE_STEPS = [
  { title: '选择存储类型', hint: '本地、S3、OneDrive…' },
  { title: '填写连接信息', hint: '路径或密钥' },
  { title: '保存并回到这里', hint: '立即可浏览' },
]

// 模块级共享状态：table/card 视图切换会重新挂载组件，但权限 ready 状态不应因此丢失
const folderConfigReady = ref(false)

export default function useFileEmptyState({ shareMode }: UseFileEmptyStateOptions) {
  const route = useRoute()
  const { storageList, storageListLoaded, findStorageByKey } = useHeaderStorageList()
  const { storageKey, fullpath } = useRouterData()
  const {
    showSearchResult,
    searchRunning,
    searchStopped,
    searchResultKeyword,
    searchResultMode,
    searchAction,
    resetSearch,
  } = useFileSearch()
  const storageConfigStore = useStorageConfigStore()
  const { loading } = useFileLoading()
  const { loadFile } = useFileData()
  const fileListLoading = computed(() => loading.value && !showSearchResult.value)

  watch(
    () => route.fullPath,
    () => {
      folderConfigReady.value = false
    }
  )

  watch(
    () => storageConfigStore.folderConfig,
    () => {
      folderConfigReady.value = true
    },
    { immediate: true }
  )

  const noAvailableStorage = computed(() => {
    if (shareMode || !storageListLoaded.value) {
      return false
    }
    return storageList.value.length === 0
  })

  const emptyActions = computed(() => {
    if (
      shareMode ||
      showSearchResult.value ||
      noAvailableStorage.value ||
      !folderConfigReady.value
    ) {
      return { canUpload: false, canNewFolder: false, canNewFile: false }
    }
    const p = storageConfigStore.permission
    return {
      canUpload: !!p.upload,
      canNewFolder: !!p.newFolder,
      canNewFile: !!p.newFile,
    }
  })

  const noStorageProps = computed(() => {
    const { isLogin, isAdmin } = storageConfigStore.loginInfo
    if (isAdmin) {
      return {
        title: '还没有存储源',
        description: '添加第一个存储源后，这里就会出现文件。',
        illustration: 'storage' as ZIllustrationName,
        steps: ADD_STORAGE_STEPS,
        ctaLabel: '添加存储源',
        ctaRoute: '/admin/storage-list',
        ctaIcon: 'plus' as const,
      }
    }
    if (isLogin) {
      return {
        title: '还没有可访问的存储源',
        description: '这个账号暂时没有被开通存储源，请联系管理员。',
        illustration: 'user' as ZIllustrationName,
      }
    }
    if (storageConfigStore.globalConfig?.showLogin) {
      return {
        title: '登录后查看你的文件',
        description: '当前没有对访客开放的存储源。',
        illustration: 'lock' as ZIllustrationName,
        ctaLabel: '前往登录',
        ctaRoute: '/login',
        ctaIcon: 'login' as const,
      }
    }
    return {
      title: '还没有可访问的存储源',
      description: '当前没有对访客开放的存储源，请联系管理员。',
      illustration: 'lock' as ZIllustrationName,
    }
  })

  const searchProps = computed(() => {
    if (searchRunning.value) {
      return {
        title: '正在搜索',
        description: '匹配结果会在扫描过程中陆续显示',
        illustration: 'search' as ZIllustrationName,
      }
    }
    if (searchStopped.value) {
      return {
        title: '搜索已停止',
        description: '已保留停止前找到的搜索结果',
        illustration: 'search' as ZIllustrationName,
      }
    }
    const scopeIndex = fileSearchScopes.findIndex((item) => item.value === searchResultMode.value)
    const scope = fileSearchScopes[scopeIndex]
    const chips = scope
      ? fileSearchScopes.slice(scopeIndex + 1).map(({ value, label }) => ({ key: value, label }))
      : []
    const keyword = searchResultKeyword.value
    return {
      title: keyword ? `没有找到 “${keyword}”` : '没有找到匹配文件',
      description: scope
        ? `已搜索范围：${scope.label}。${chips.length ? '扩大范围，或换个关键词再试。' : '换个关键词再试。'}`
        : '换个关键词再试。',
      illustration: 'search' as ZIllustrationName,
      chips,
      actions: [CLEAR_SEARCH_ACTION],
    }
  })

  const shareSegments = computed(() =>
    normalizeRouteValue(route.query.path, '/').split('/').filter(Boolean)
  )

  const folderName = computed(() => {
    if (shareMode) {
      return shareSegments.value[shareSegments.value.length - 1] ?? ''
    }
    const segments = fullpath.value
    return segments?.length
      ? segments[segments.length - 1]
      : (findStorageByKey(storageKey.value)?.name ?? '')
  })

  const folderTitle = computed(() => {
    if (folderName.value) {
      return `“${folderName.value}” 是空的`
    }
    return shareMode ? '这个分享是空的' : '这个文件夹是空的'
  })

  const emptyProps = computed(() => {
    if (noAvailableStorage.value) {
      return { ...noStorageProps.value, noAvailableStorage: true }
    }
    if (showSearchResult.value) {
      return searchProps.value
    }
    const canDrop =
      emptyActions.value.canUpload ||
      emptyActions.value.canNewFolder ||
      emptyActions.value.canNewFile
    const illustration: ZIllustrationName = canDrop ? 'folder-upload' : 'folder'
    return { title: folderTitle.value, illustration, ...emptyActions.value }
  })

  const onEmptyAction = (key: string) => {
    if (key === 'clear-search') {
      resetSearch()
      loadFile()
    }
  }

  const onEmptyChip = (mode: string) => {
    void searchAction(mode)
  }

  return {
    noAvailableStorage,
    fileListLoading,
    folderName,
    emptyProps,
    searchActive: computed(() => showSearchResult.value),
    onEmptyAction,
    onEmptyChip,
  }
}
