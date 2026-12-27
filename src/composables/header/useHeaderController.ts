import { computed, inject, onMounted, ref, watch } from 'vue'
import { checkLoginReq, logoutReq } from '~/api/home/user'
import { getPasskeyEnabledReq } from '~/api/home/passkey'
import { get2FASystemEnabledReq } from '~/api/home/user-2fa'
import { isPreviewPage } from '~/utils/preview-page'
import useFileData from '~/composables/file/useFileData'
import useFileOperator from '~/composables/file/useFileOperator'
import useGalleryViewMode from '~/composables/file/useGalleryViewMode'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import useBreadcrumb from '~/composables/header/useHeaderBreadcrumb'
import useBreadcrumbSiblings from '~/composables/header/useBreadcrumbSiblings'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import useFileSearch from '~/composables/file/useFileSearch'
import useSetting from '~/composables/header/useSetting'
import useCustomCode from '~/composables/useCustomCode'
import useFileDataStore from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'
import type { HeaderAction } from '~/types/header-action'
import { clearToken } from '~/utils/auth'
import { resolveAdminEntryTarget } from '~/utils/login-redirect'
import IconCloudArrowUp from '~icons/lucide/upload'
import Cog8ToothIcon from '~icons/lucide/settings'
import IconFolderPlus from '~icons/lucide/folder-plus'
import IconKeyboard from '~icons/lucide/keyboard'
import IconLinkVariant from '~icons/lucide/link'
import IconShareVariant from '~icons/lucide/share-2'
import IconStarOutline from '~icons/lucide/star'

interface HeaderDialogActions {
  openMyShare: () => void
  openMyShortLink: () => void
  openMyFavorite: () => void
}

interface BreadcrumbItem {
  href?: string
}

export default function useHeaderController(dialogActions: HeaderDialogActions) {
  const router = useRouter()
  const route = useRoute()
  const storageConfigStore = useStorageConfigStore()
  const fileDataStore = useFileDataStore()
  const { loadStorageSourceList, currentStorageKey, storageList } = useHeaderStorageList()
  const { loadFile } = useFileData()
  const { buildBreadcrumbData, breadcrumbData } = useBreadcrumb()
  const { loadBreadcrumbSiblings } = useBreadcrumbSiblings()
  const { resetGalleryViewMode } = useGalleryViewMode()
  const { newFolder } = useFileOperator()
  const { openUploadDialog, uploadProgressInfoStatistics } = useFileUpload()
  const { openSettingVisible, zfileSettingCache } = useSetting()

  const breadcrumbSize = computed(() => {
    const size = zfileSettingCache.value.view?.breadcrumbSize
    if (size === 1) return 'sm'
    if (size === 3) return 'lg'
    return 'md'
  })

  onMounted(() => {
    void loadStorageSourceList().then(() => buildBreadcrumbData())
  })

  const { showSearchResult, resetSearch } = useFileSearch()

  const isSharePage = computed(() => route.meta?.guestScene === 'share')
  const clickBreadcrumb = (item: BreadcrumbItem) => {
    if (!item.href) return
    const isCurrentPath = !isPreviewPage(route) && router.resolve(item.href).path === route.path
    resetSearch()
    void router.push(item.href)
    if (isCurrentPath && !isSharePage.value) loadFile(undefined)
  }

  watch(
    () => route.params.storageKey,
    (value) => {
      if (value === undefined) {
        currentStorageKey.value = ''
        resetGalleryViewMode()
      }
    }
  )

  const toLoginView = () => {
    window.location.href = '/login'
  }

  useCustomCode(
    'file',
    () => storageConfigStore.globalConfig.customCss,
    () => storageConfigStore.globalConfig.customJs
  )

  void checkLoginReq().then((response) => {
    storageConfigStore.updateLoginInfo(response.data)
  })

  const passkeyEnabled = ref(false)
  const twoFactorEnabled = ref(false)
  const ldapManaged = computed(() => storageConfigStore.loginInfo.ldapManaged === true)

  watch(
    () => storageConfigStore.loginInfo.isLogin,
    (isLogin) => {
      if (!isLogin) {
        passkeyEnabled.value = false
        twoFactorEnabled.value = false
        return
      }
      void getPasskeyEnabledReq()
        .then((response) => {
          passkeyEnabled.value = !!response.data
        })
        .catch((error) => {
          passkeyEnabled.value = false
          console.error('[header] 获取 Passkey 状态失败', error)
        })
      void get2FASystemEnabledReq()
        .then((response) => {
          twoFactorEnabled.value = !!response.data
        })
        .catch((error) => {
          twoFactorEnabled.value = false
          console.error('[header] 获取双因素认证状态失败', error)
        })
    },
    { immediate: true }
  )

  const reload = inject<(() => void) | undefined>('reload')
  const logout = () => {
    const fromPath = route.fullPath
    void logoutReq().finally(() => {
      storageConfigStore.updateLoginInfo({
        isLogin: false,
        isAdmin: false,
        username: '',
        nickname: '',
        adminLoginRedirect: '',
        loginPolicy: undefined,
        ldapManaged: false,
      })
      clearToken()
      fileDataStore.updateFileList([])
      console.info('[auth] logout: cleared token, loginInfo and fileList', { from: fromPath })
      void router
        .replace('/')
        .catch((error) => {
          console.error('[auth] logout: redirect failed', error)
        })
        .finally(() => reload?.())
    })
  }
  const toAdmin = () => {
    void router.push(
      resolveAdminEntryTarget(router, storageConfigStore.loginInfo.adminLoginRedirect)
    )
  }
  const shortcutDialogVisible = ref(false)
  const openShortcutDialog = () => {
    shortcutDialogVisible.value = true
  }
  const activeStorageKey = computed(() =>
    route.params.storageKey ? String(route.params.storageKey) : ''
  )
  const headerActions = computed<HeaderAction[]>(() => [
    {
      key: 'header_my_share',
      label: '我的分享',
      icon: IconShareVariant,
      group: 'main',
      order: 1,
      onClick: dialogActions.openMyShare,
      visible: !isSharePage.value,
    },
    {
      key: 'header_my_shortlink',
      label: '我的短链',
      icon: IconLinkVariant,
      group: 'main',
      order: 2,
      onClick: dialogActions.openMyShortLink,
      visible: !isSharePage.value && !!storageConfigStore.loginInfo.isLogin,
    },
    {
      key: 'header_my_favorite',
      label: '我的收藏',
      icon: IconStarOutline,
      group: 'main',
      order: 3,
      onClick: dialogActions.openMyFavorite,
      visible: Boolean(
        !isSharePage.value &&
        storageConfigStore.loginInfo.isLogin &&
        storageConfigStore.favoriteEnabled
      ),
    },
    {
      key: 'header_shortcuts',
      label: '快捷键',
      icon: IconKeyboard,
      group: 'global',
      order: 2,
      onClick: openShortcutDialog,
      visible: !isSharePage.value,
    },
    {
      key: 'header_new_folder',
      label: '新建文件夹',
      icon: IconFolderPlus,
      group: 'create',
      order: 1,
      onClick: newFolder,
      visible: Boolean(route.params.storageKey && storageConfigStore.permission.newFolder),
    },
    {
      key: 'header_upload',
      label: '上传',
      icon: IconCloudArrowUp,
      group: 'create',
      order: 2,
      onClick: openUploadDialog,
      badge: uploadProgressInfoStatistics.value?.totalUploadingAndWaiting ?? 0,
      visible: Boolean(
        route.params.storageKey &&
        (storageConfigStore.permission.upload || storageConfigStore.permission.uploadFolder)
      ),
    },
    {
      key: 'header_settings',
      label: '设置',
      icon: Cog8ToothIcon,
      group: 'global',
      order: 4,
      onClick: openSettingVisible,
      visible: true,
    },
  ])

  return {
    activeStorageKey,
    breadcrumbData,
    breadcrumbSize,
    clickBreadcrumb,
    currentStorageKey,
    headerActions,
    isSharePage,
    ldapManaged,
    loadBreadcrumbSiblings,
    logout,
    newFolder,
    openSettingVisible,
    openUploadDialog,
    passkeyEnabled,
    shortcutDialogVisible,
    showSearchResult: computed(() => showSearchResult.value),
    storageList,
    toAdmin,
    toLoginView,
    twoFactorEnabled,
  }
}
