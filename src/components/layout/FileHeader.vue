<template>
  <div
    class="zf-header"
    :class="[`zf-header--${headerLayout}`, { 'zf-header--preview': previewPage }]"
  >
    <div class="zf-header__global">
      <div class="zf-header__identity">
        <HeaderLogo />
        <span v-if="!isSharePage" class="zf-header__divider" aria-hidden="true" />
        <HeaderStorageSelect
          v-if="!isSharePage"
          :model-value="currentStorageKey"
          :items="storageList"
          :is-admin="!!storageConfigStore.loginInfo.isAdmin"
          @update:model-value="selectStorage"
        />
      </div>
      <div v-if="!previewPage" class="zf-header__search-slot">
        <ExtensionSlot name="file-header.search-trigger" />
      </div>
      <div class="zf-header__right">
        <el-tooltip
          v-if="!previewPage && announcementToggleVisible"
          :content="announcementVisible ? '隐藏公告' : '显示公告'"
          placement="bottom"
        >
          <button
            type="button"
            class="zf-btn-action zf-header__account-button"
            :class="{ 'zf-header__account-button--active': announcementVisible }"
            aria-label="站点公告"
            :aria-pressed="announcementVisible"
            @click="toggleAnnouncement"
          >
            <i-heroicons-megaphone class="h-5 w-5" aria-hidden="true" />
          </button>
        </el-tooltip>
        <DarkModeToggle />
        <HeaderUserMenu
          v-if="storageConfigStore.loginInfo.isLogin"
          :username="storageConfigStore.loginInfo.username"
          :nickname="storageConfigStore.loginInfo.nickname"
          :is-admin="!!storageConfigStore.loginInfo.isAdmin"
          :ldap-managed="ldapManaged"
          :login-policy="storageConfigStore.loginInfo.loginPolicy"
          :password-enabled="storageConfigStore.globalConfig.passwordLoginEnable !== false"
          :passkey-enabled="passkeyEnabled"
          :two-factor-enabled="twoFactorEnabled"
          @to-admin="toAdmin"
          @update-password="accountDialogsRef?.openUpdatePwdDialog()"
          @manage-email="accountDialogsRef?.openEmailManagementDialog()"
          @manage-passkey="accountDialogsRef?.openPasskeyManagementDialog()"
          @manage-sso="accountDialogsRef?.openSsoAccountManagementDialog()"
          @manage-two-factor="accountDialogsRef?.openTwoFactorManagementDialog()"
          @logout="logout"
        />
        <button
          v-else-if="storageConfigStore.globalConfig.showLogin"
          type="button"
          class="zf-btn-action zf-header__account-button"
          aria-label="登录账号"
          title="登录账号"
          @click="toLoginView"
        >
          <i-mdi-login-variant class="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
    <div class="zf-header__context">
      <div
        class="zf-header__breadcrumb"
        :class="{ 'zf-header__breadcrumb--nested': !isSharePage && breadcrumbData.length > 1 }"
      >
        <Breadcrumb
          class="min-w-0 flex-1"
          :items="breadcrumbData"
          :size="breadcrumbSize"
          :spacing="isMobile && !isSharePage ? 4 : undefined"
          :leading-icon="!isSharePage"
          :load-siblings="isSharePage ? undefined : loadBreadcrumbSiblings"
          :status-active="showSearchResult && !isMobile"
          :pending-current="!isSharePage && navigating && refreshPhase !== 'idle'"
          @breadcrumb-click="clickBreadcrumb"
        >
          <template v-if="showSearchResult && !isMobile" #breadcrumb-item>
            <ExtensionSlot name="file-header.search-status" :storage-name="currentStorageName" />
          </template>
          <template v-if="!previewPage && !isSharePage && !showSearchResult" #trailing>
            <ExtensionSlot name="file-header.dir-cache-status" />
          </template>
        </Breadcrumb>
        <ExtensionSlot v-if="!previewPage" name="file-header.search-restore" />
      </div>
      <HeaderActionBar
        v-if="!previewPage"
        :actions="headerActions"
        :header-layout="headerLayout"
        :storage-name="currentStorageName"
        :show-search="searchAvailable"
        :show-account="
          Boolean(storageConfigStore.loginInfo.isLogin || storageConfigStore.globalConfig.showLogin)
        "
        :allow-customize="!isSharePage"
        class="zf-header__actions"
      />
    </div>
    <div v-if="showSearchResult && isMobile" class="zf-header__search-row">
      <ExtensionSlot name="file-header.search-status" compact :storage-name="currentStorageName" />
    </div>
  </div>

  <FilePreferenceDrawer v-if="preferenceDrawerMounted" />
  <ShortcutDialog v-if="shortcutDialogMounted" v-model="shortcutDialogVisible" />
  <HeaderAccountDialogs
    ref="accountDialogsRef"
    :passkey-enabled="passkeyEnabled"
    :storage-list="storageList"
    :active-storage-key="activeStorageKey"
  />
  <ExtensionSlot
    v-if="!previewPage"
    name="file-header.search-dialog"
    :header-layout="headerLayout"
    :storage-name="currentStorageName"
  />
</template>

<script setup lang="ts">
import { isPreviewPage } from '~/utils/preview-page'
import HeaderLogo from '~/components/file/HeaderLogo.vue'
import HeaderActionBar from '~/components/layout/HeaderActionBar.vue'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import useStorageConfigStore from '~/stores/storage-config'
import HeaderAccountDialogs from '~/components/layout/header/HeaderAccountDialogs.vue'
import HeaderUserMenu from '~/components/layout/header/HeaderUserMenu.vue'
const ShortcutDialog = defineAsyncComponent(() => import('~/components/layout/ShortcutDialog.vue'))
const FilePreferenceDrawer = defineAsyncComponent(
  () => import('~/components/file/FilePreferenceDrawer.vue')
)
import useLazyMount from '~/composables/useLazyMount'
import useSetting from '~/composables/header/useSetting'
import HeaderStorageSelect from '~/components/layout/header/HeaderStorageSelect.vue'
import useHeaderController from '~/composables/header/useHeaderController'
import useSiteAnnouncement from '~/composables/file/useSiteAnnouncement'
import { isMobile } from '~/utils'
import useFileLoading from '~/composables/file/useFileLoading'
import useFileHeaderSearch from '~/composables/header/useFileHeaderSearch'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import useFileData from '~/composables/file/useFileData'

const { navigating, refreshPhase } = useFileLoading()
const accountDialogsRef = ref<InstanceType<typeof HeaderAccountDialogs>>()
const route = useRoute()
const router = useRouter()
const previewPage = computed(() => isPreviewPage(route))
const storageConfigStore = useStorageConfigStore()

const {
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
  passkeyEnabled,
  shortcutDialogVisible,
  showSearchResult,
  storageList,
  toAdmin,
  toLoginView,
  twoFactorEnabled,
} = useHeaderController({
  openMyShare: () => accountDialogsRef.value?.openMyShare(),
  openMyShortLink: () => accountDialogsRef.value?.openMyShortLink(),
  openMyFavorite: () => accountDialogsRef.value?.openMyFavorite(),
})

const { visible: preferenceDrawerVisible } = useSetting()
const preferenceDrawerMounted = useLazyMount(preferenceDrawerVisible)
const shortcutDialogMounted = useLazyMount(shortcutDialogVisible)

const {
  visible: announcementVisible,
  dismissed: announcementDismissed,
  toggle: toggleAnnouncement,
} = useSiteAnnouncement()
const announcementToggleVisible = computed(
  () => announcementDismissed.value && route.meta?.guestScene === 'fileHome'
)
const { findStorageByKey } = useHeaderStorageList()
const { loadFile } = useFileData()
const { searchAvailable } = useFileHeaderSearch({
  currentStorageKey,
  findStorageByKey,
  loadFile: () => loadFile(undefined),
})
const selectStorage = (key: string) => {
  // 预览中的编辑器可能拒绝离开，导航成功后再由路由同步选中项。
  if (previewPage.value) void router.push('/' + key)
  else currentStorageKey.value = key
}
const headerLayout = computed(() => storageConfigStore.globalConfig.headerLayout)
const currentStorageName = computed(
  () => storageList.value.find((item) => item.key === currentStorageKey.value)?.name
)
</script>

<style scoped lang="scss">
.zf-header {
  @apply bg-surface text-regular;
  --zf-header-logo-height: 28px;
}
.zf-header__global {
  @apply flex min-w-0 items-center gap-1 px-3 md:grid md:gap-6 md:px-6;
  height: 48px;
  grid-template-columns: minmax(180px, 1fr) minmax(220px, 360px) minmax(92px, 1fr);
}
.zf-header__identity {
  @apply flex min-w-0 flex-1 items-center gap-2 md:gap-3;
}
.zf-header__divider {
  @apply w-px shrink-0 bg-border-light;
  height: 18px;
}
.zf-header__search-slot {
  @apply flex min-w-0 shrink-0 justify-center;
}
.zf-header__right {
  @apply flex shrink-0 items-center justify-end gap-0 md:gap-1.5;
}
.zf-header__account-button {
  @apply inline-flex h-10 w-9 items-center justify-center rounded-zf-md border-0 bg-transparent p-0 text-secondary transition-colors hover:bg-zf-hover hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp md:h-8 md:w-8;
}
.zf-header__account-button--active {
  @apply text-zp;
}
.zf-header__context {
  @apply flex min-w-0 items-center gap-2 border-y border-border-light px-3 md:gap-4 md:px-6;
  height: 44px;
}
.zf-header__breadcrumb {
  @apply flex min-w-0 flex-1 items-center;
}
.zf-header__actions {
  @apply min-w-10 shrink-0;
  width: 56%;
}
@media (max-width: 767px) {
  .zf-header__breadcrumb--nested :deep(.zf-bc__row > .zf-bc__cell:first-child .zf-bc__seg-text) {
    @apply sr-only;
  }
  .zf-header__breadcrumb--nested :deep(.zf-bc) {
    --bc-pad-x: 3px;
  }
  .zf-header__breadcrumb--nested ~ .zf-header__actions {
    max-width: calc(100% - 12.5rem);
  }
}
@media (min-width: 768px) {
  .zf-header__global {
    height: 44px;
  }
  .zf-header__context {
    height: 40px;
  }
  .zf-header--single {
    @apply grid items-center gap-3.5 border-b border-border-light px-6;
    --zf-header-logo-height: 26px;
    height: 56px;
    grid-template-columns: auto minmax(0, 1fr) clamp(40px, 22vw, 244px) 32px auto;
  }
  .zf-header--single .zf-header__global,
  .zf-header--single .zf-header__context {
    display: contents;
  }
  .zf-header--single .zf-header__identity {
    max-width: 280px;
    grid-column: 1;
    grid-row: 1;
  }
  .zf-header--single .zf-header__breadcrumb {
    @apply border-l border-border-light pl-3;
    grid-column: 2;
    grid-row: 1;
  }
  .zf-header--single .zf-header__actions {
    width: 100%;
    grid-column: 3;
    grid-row: 1;
  }
  .zf-header--single .zf-header__search-slot {
    grid-column: 4;
    grid-row: 1;
  }
  .zf-header--single .zf-header__right {
    grid-column: 5;
    grid-row: 1;
  }
}
@media (min-width: 768px) and (max-width: 1023px) {
  .zf-header__global {
    grid-template-columns: minmax(260px, 1fr) minmax(0, 1fr) auto;
  }
  .zf-header--single {
    @apply gap-2 px-4;
    grid-template-columns: minmax(0, 220px) minmax(0, 1fr) minmax(40px, 20vw) 32px auto;
  }
}
@media (min-width: 768px) {
  .zf-header--single.zf-header--preview {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
  .zf-header--preview .zf-header__right {
    grid-column: 3;
  }
}
.zf-header__search-row {
  @apply flex min-h-11 items-center border-b border-border-light bg-surface px-3 py-1.5;
}
</style>
