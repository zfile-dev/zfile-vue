<template>
  <div class="zf-admin-layout admin-layout-root flex flex-col lg:block">
    <Transition name="zf-admin-sidebar">
      <div v-if="sidebarOpen" class="relative z-50 lg:hidden">
        <div class="zf-scrim fixed inset-0" @click="sidebarOpen = false" />
        <div class="fixed inset-0 flex" @click.self="sidebarOpen = false">
          <div class="zf-admin-sidebar__panel relative mr-16 flex w-full max-w-xs flex-1">
            <div class="flex grow flex-col bg-surface">
              <div class="flex h-16 shrink-0 items-center justify-between px-6">
                <img class="h-8 w-auto" :src="adminLogoHorizontal" alt="ZFile" />
                <button
                  type="button"
                  class="-m-2.5 p-2.5 text-placeholder hover:text-secondary"
                  @click="sidebarOpen = false"
                >
                  <span class="sr-only">关闭侧边栏</span>
                  <i-heroicons-x-mark class="h-6 w-6" aria-hidden="true" />
                </button>
              </div>
              <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-2">
                <AdminSidebarNav :menu-groups="menuGroups" mobile />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <div
      :class="[
        isCollapsed ? 'lg:w-20' : 'lg:w-72',
        'hidden border-r border-border bg-surface transition-[width] duration-300 ease-in-out lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:flex-col',
      ]"
    >
      <div class="flex h-14 shrink-0 items-center border-b border-border-light px-6">
        <div class="flex shrink-0 items-center">
          <button
            type="button"
            class="flex shrink-0 cursor-pointer items-center rounded-zf-sm border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            aria-label="打开前台首页"
            @click="openHomePage"
          >
            <img
              class="h-8 w-auto transition-transform duration-300"
              :class="isCollapsed ? 'scale-110' : ''"
              :src="isCollapsed ? adminLogoBasic : adminLogoHorizontal"
              alt="ZFile"
            />
          </button>
          <Transition name="fade">
            <el-badge
              v-if="!isCollapsed"
              :value="updateInfo?.updateAvailable ? 'NEW' : ''"
              :hidden="!updateInfo?.updateAvailable"
              type="danger"
              :offset="[10, -2]"
              class="ml-2"
            >
              <button
                type="button"
                class="group cursor-pointer rounded-zf-sm border-0 bg-transparent px-1 py-0.5 text-xs font-bold tracking-tighter text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                :aria-label="
                  updateInfo?.updateAvailable
                    ? `发现新版本 ${updateInfo.latestVersion}，查看版本更新`
                    : `查看版本更新 ${adminVersion}`
                "
                :title="
                  updateInfo?.updateAvailable
                    ? `发现新版本 ${updateInfo.latestVersion}`
                    : '查看版本更新'
                "
                @click="openChangeLog"
              >
                <span class="opacity-70 transition-opacity group-hover:opacity-100">
                  {{ adminVersion }}
                </span>
              </button>
            </el-badge>
          </Transition>
        </div>
      </div>

      <AdminSidebarNav :menu-groups="menuGroups" :is-collapsed="isCollapsed" />
    </div>

    <div
      :class="[
        isCollapsed ? 'lg:pl-20' : 'lg:pl-72',
        'flex min-h-0 flex-1 flex-col transition-[padding] duration-300 ease-in-out lg:h-screen',
      ]"
    >
      <AdminTopBar
        :is-collapsed="isCollapsed"
        :username="adminUsername"
        :nickname="adminNickname"
        :menu-groups="menuGroups"
        @open-sidebar="sidebarOpen = true"
        @toggle-collapse="isCollapsed = !isCollapsed"
        @logout="handleLogout"
      />

      <main class="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-surface dark:bg-page">
        <div
          id="admin-float-layer"
          class="pointer-events-none absolute inset-8 z-20 sm:inset-x-8 sm:inset-y-12 lg:inset-x-10 lg:inset-y-14"
        ></div>
        <div
          ref="adminScrollContainerRef"
          class="admin-main-content h-full min-h-0 flex-1 overflow-y-auto sm:p-6 lg:p-8"
        >
          <div class="zf-admin-body zf-admin-body--enter">
            <AdminStorageRuleSource
              v-if="route.meta.storageRule"
              :key="route.path"
              v-slot="{ storageItem }"
              :storage-id="String(route.params.storageId)"
            >
              <router-view :storage-item="storageItem" />
            </AdminStorageRuleSource>
            <router-view v-else />
          </div>
        </div>
        <div id="admin-save-layer" class="z-20 shrink-0"></div>
      </main>
    </div>
  </div>

  <AdminUpdateDialog
    v-model="updateDialogVisible"
    :releases="dialogReleases"
    :initial-tab="updateTab"
    :loading="updateLoading"
    :info="updateInfo"
    :error="updateError"
    @retry="checkUpdate(false)"
  />

  <AdminUpdateNotice
    :visible="updateNoticeVisible"
    :info="updateInfo"
    @view="viewUpdateDetails"
    @dismiss="dismissUpdateNotice"
    @close="updateNoticeClosed = true"
  />
</template>

<script setup lang="ts">
import { provide } from 'vue'
import { openPage } from '~/utils'
import useAdminLayout from '~/composables/admin/layout/admin-layout'
import {
  buildAdminMenuGroups,
  markAdminMenuByProAuthorization,
} from '~/composables/admin/layout/admin-menu'
import { getExtensionContributions } from '~/extensions/registry'

import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import useCustomCode from '~/composables/useCustomCode'
import {
  loadSecurityConfigReq,
  loadSiteConfigReq,
  loadViewConfigReq,
} from '~/api/admin/admin-setting'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

const { configData: siteConfig } = useAdminConfigPage(loadSiteConfigReq, undefined, undefined, {
  cacheKey: 'admin-config-site',
})
const { configData: securityConfig } = useAdminConfigPage(
  loadSecurityConfigReq,
  undefined,
  undefined,
  {
    cacheKey: 'admin-config-security',
  }
)

const { configData: customCodeConfig } = useAdminConfigPage(
  loadViewConfigReq,
  undefined,
  undefined,
  {
    cacheKey: 'admin-config-view',
  }
)
useCustomCode(
  'admin',
  () => customCodeConfig.value?.adminCustomCss,
  () => customCodeConfig.value?.adminCustomJs
)

import { logoutReq, checkLoginReq } from '~/api/home/user'
import { loadGlobalSiteConfigReq } from '~/api/home/home'
import { clearToken } from '~/utils/auth'
import useStorageConfigStore from '~/stores/storage-config'
import AdminSidebarNav from '~/components/admin/layout/AdminSidebarNav.vue'
import MessageBox from '~/components/messageBox/messageBox'
import useDnsHealthStore from '~/stores/dns-health'
import useRuntimeEnvStore from '~/stores/runtime-env'
import AdminStorageRuleSource from '~/components/admin/storage-rule/AdminStorageRuleSource.vue'
import AdminTopBar from '~/components/admin/layout/AdminTopBar.vue'
import { releaseGuides } from '~/features/whats-new'
import type { ReleaseGuide } from '~/types/admin/release-guide'
import AdminUpdateDialog from '~/components/admin/layout/AdminUpdateDialog.vue'
import AdminUpdateNotice from '~/components/admin/layout/AdminUpdateNotice.vue'
import { checkUpdateReq, type UpdateCheckResult } from '~/api/admin/admin-update'
import useDarks from '~/composables/useDarks'
import zfileBasicLogo from '~/assets/icons/zfile-basic.svg'
import zfileHorizontalLogo from '~/assets/icons/zfile-horizontal.svg'
import zfileHorizontalDarkLogo from '~/assets/icons/zfile-horizontal-dark.svg'
const dnsHealthStore = useDnsHealthStore()
const runtimeEnvStore = useRuntimeEnvStore()
const storageConfigStore = useStorageConfigStore()

const router = useRouter()
const route = useRoute()

const adminScrollContainerRef = ref<HTMLElement | null>(null)
provide('adminScrollContainerRef', adminScrollContainerRef)

const sidebarOpen = ref(false)
const isCollapsed = useStorage('zfile-admin-sidebar-collapsed', false)
registerUserPreference({
  key: 'zfile-admin-sidebar-collapsed',
  ref: isCollapsed,
})

const adminUsername = ref('admin')
const adminNickname = ref('')
const updateDialogVisible = ref(false)
const updateTab = ref<'features' | 'log'>('log')
const dialogReleases = shallowRef<ReleaseGuide[]>([])
const seenVersion = useStorage('zfile-admin-release-guide:' + import.meta.env.BASE_URL, '')
const runningVersion = window.__ZFILE_VERSION__ || constant.version
const guides = computed(() =>
  releaseGuides(runningVersion, siteConfig.value?.releaseGuideBaseline, seenVersion.value)
)

const showUpdates = (releases: ReleaseGuide[], tab: 'features' | 'log') => {
  dialogReleases.value = releases
  updateTab.value = tab
  updateDialogVisible.value = true
}

const updateLoading = ref(false)
const updateChecked = ref(false)
const updateInfo = ref<UpdateCheckResult | null>(null)
const updateError = ref('')
const updateNoticeClosed = ref(false)
const dismissedUpdateNoticeVersion = useStorage('zfile-update-dismissed-version', '')
const toast = useToast()

const updateNoticeVisible = computed(() => {
  const latestVersion = updateInfo.value?.latestVersion
  return Boolean(
    siteConfig.value?.siteAdminVersionOpenChangeLog &&
    !updateDialogVisible.value &&
    updateInfo.value?.updateAvailable &&
    latestVersion &&
    dismissedUpdateNoticeVersion.value !== latestVersion &&
    !updateNoticeClosed.value
  )
})

const adminVersion = computed(() => {
  const currentVersion = updateInfo.value?.currentVersion || runningVersion
  return currentVersion && currentVersion !== 'unknown' ? currentVersion : constant.version
})

const resolveUpdateError = (error: unknown): string => {
  const err = error as { response?: { data?: { message?: string } }; message?: string }
  return err?.response?.data?.message || err?.message || '请检查服务器网络连接后重试'
}

const checkUpdate = (silent = true) => {
  if (updateLoading.value) return
  updateLoading.value = true
  updateError.value = ''
  checkUpdateReq()
    .then((res) => {
      if (updateInfo.value?.latestVersion !== res.data?.latestVersion) {
        updateNoticeClosed.value = false
      }
      updateInfo.value = res.data
    })
    .catch((error) => {
      updateError.value = resolveUpdateError(error)
      if (!silent) {
        toast.error(updateError.value)
      }
    })
    .finally(() => {
      updateChecked.value = true
      updateLoading.value = false
    })
}

const viewUpdateDetails = () => {
  updateNoticeClosed.value = true
  showUpdates(guides.value.available, 'log')
}

const dismissUpdateNotice = () => {
  const latestVersion = updateInfo.value?.latestVersion
  if (latestVersion) {
    dismissedUpdateNoticeVersion.value = latestVersion
    toast.info('此版本将不再提示右上角弹窗。')
  }
  updateNoticeClosed.value = true
}

watch(
  () => siteConfig.value?.siteAdminVersionOpenChangeLog,
  (enabled) => {
    if (enabled && !updateChecked.value) {
      const { unread } = guides.value
      if (unread.length) {
        showUpdates(unread, 'features')
        seenVersion.value = unread[0].version
      }
      checkUpdate(true)
    }
  },
  { immediate: true }
)

onMounted(() => {
  checkLoginReq()
    .then((res) => {
      if (res.data) {
        adminUsername.value = res.data.username || 'admin'
        adminNickname.value = res.data.nickname || ''
      }
    })
    .catch(() => {})
})

getExtensionContributions('adminLayoutSetup').forEach((setup) => setup())

const adminLogoBasic = computed(() => zfileBasicLogo)
const { isDark } = useDarks()
const adminLogoHorizontal = computed(() =>
  isDark.value ? zfileHorizontalDarkLogo : zfileHorizontalLogo
)

const { rebuildTitle } = useAdminLayout(router, route)

watch(
  () => route.path,
  () => {
    rebuildTitle()
    sidebarOpen.value = false
    adminScrollContainerRef.value?.scrollTo({ top: 0 })
  },
  {
    immediate: true,
  }
)

const handleLogout = () => {
  const secureEntryPromise = loadSecurityConfigReq().then((res) => {
    securityConfig.value = res.data
    return res.data.secureLoginEntry
  })

  logoutReq().finally(() => {
    clearToken()
    console.info('[auth] logout: cleared token')
    secureEntryPromise
      .then((entry) => redirectToLogin(entry))
      .catch(() => redirectToLogin(securityConfig.value?.secureLoginEntry))
  })
}

const redirectToLogin = (entry?: string | null) => {
  router.push(entry ? `/login/${entry}` : '/login')
}

const menuGroups = computed(() => {
  const groups = buildAdminMenuGroups({
    dnsWarning: dnsHealthStore.hasWarning,
  })
  return markAdminMenuByProAuthorization(groups)
})

onMounted(() => {
  if (storageConfigStore.globalConfig.licenseMaxUsers === undefined) {
    loadGlobalSiteConfigReq(false)
      .then((res) => {
        storageConfigStore.updateGlobalConfig(res.data)
      })
      .catch(() => {})
  }
})

onMounted(() => {
  dnsHealthStore.fetchStatus().then(() => {
    if (
      dnsHealthStore.hasWarning &&
      !dnsHealthStore.loginNotifyDisabled &&
      !dnsHealthStore.notifiedThisSession
    ) {
      dnsHealthStore.notifiedThisSession = true
      MessageBox.confirm(
        '系统检测到 DNS 解析异常，可能会影响存储源连接和文件访问。建议前往 DNS 设置页面查看详情。',
        'DNS 异常提醒',
        {
          confirmButtonText: '前往设置',
          cancelButtonText: '不再提示',
          distinguishCancelAndClose: true,
          type: 'warning',
        }
      )
        .then(() => {
          router.push('/admin/dns-setting')
        })
        .catch((action) => {
          // 「不再提示」(cancel) 持久化关闭弹窗；点 X(close) 仅本次跳过，下次登录仍弹
          if (action === 'cancel') {
            dnsHealthStore.setLoginNotifyDisabled(true).catch((e) => {
              console.error('[AdminLayout] 关闭 DNS 登录提醒失败:', e)
            })
          }
        })
    }
  })
})

onMounted(() => {
  runtimeEnvStore.ensureLoaded().then((env) => {
    if (!env) return
    if (!env.inContainer) return
    if (!runtimeEnvStore.hasHighSeverityRisk) return
    const dbItem = runtimeEnvStore.dbCriticalPath
    const dbPath = dbItem?.containerPath || '/root/.zfile-v4/db'
    const isAnonVolume = dbItem?.status === 'ANON_VOLUME'
    const message = isAnonVolume
      ? `数据库目录 ${dbPath} 当前落在 Docker 匿名卷中，容器重建（升级/重装/重新创建）后所有配置和数据将丢失。请通过 -v 显式映射到宿主目录。`
      : `数据库目录 ${dbPath} 未通过 -v 映射到宿主机。容器重启后所有配置和数据将丢失。`
    const title = isAnonVolume ? '检测到关键路径命中匿名卷' : '检测到关键路径未映射'
    MessageBox.confirm(message, title, {
      confirmButtonText: '查看挂载映射',
      cancelButtonText: '稍后处理',
      type: 'warning',
      distinguishCancelAndClose: true,
    })
      .then(() => {
        router.push({ path: '/admin/dashboard', hash: '#mounts' })
      })
      .catch(() => {})
  })
})

const openHomePage = () => {
  if (siteConfig.value?.siteAdminLogoTargetMode === '_self') {
    window.location.href = '/'
  } else {
    openPage('/')
  }
}

const openChangeLog = () => {
  if (siteConfig.value?.siteAdminVersionOpenChangeLog) {
    const { available } = guides.value
    showUpdates(
      available,
      available.length && !updateInfo.value?.updateAvailable ? 'features' : 'log'
    )
    if (!updateInfo.value && !updateLoading.value) {
      checkUpdate(updateTab.value === 'features')
    }
  }
}
</script>

<style scoped>
.admin-layout-root {
  /* Android Chrome 的 100vh 会受地址栏影响，优先用动态视口避免底部内容被遮住。 */
  height: 100vh;
  height: 100dvh;
}

@media (min-width: 1024px) {
  .admin-layout-root {
    height: 100%;
  }
}

.admin-main-content :deep([data-admin-located]) {
  border-radius: var(--zf-radius-md);
  outline: 2px solid var(--el-color-warning);
  outline-offset: 3px;
  box-shadow: 0 0 0 8px rgba(var(--el-color-warning-rgb), 0.18);
}

.admin-main-content :deep(:is(h1, h2, h3, h4)[data-admin-located]) {
  @apply w-fit;
}

/* 设置分组会裁切溢出内容，利用行内留白完整显示描边。 */
.admin-main-content :deep(.zf-admin-setting-row[data-admin-located]),
.admin-main-content :deep(.zf-admin-status-card[data-admin-located]),
.admin-main-content :deep([role='tab'][data-admin-located]),
.admin-main-content :deep(label[data-admin-located]:has([data-admin-search-target])) {
  border-radius: var(--zf-radius-lg);
  outline-offset: -5px;
  box-shadow: inset 0 0 0 8px rgba(var(--el-color-warning-rgb), 0.18);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.zf-admin-sidebar-enter-active,
.zf-admin-sidebar-leave-active {
  transition: opacity 0.3s linear;
}

.zf-admin-sidebar-enter-from,
.zf-admin-sidebar-leave-to {
  opacity: 0;
}

.zf-admin-sidebar-enter-active .zf-admin-sidebar__panel,
.zf-admin-sidebar-leave-active .zf-admin-sidebar__panel {
  transition: transform 0.3s ease-in-out;
}

.zf-admin-sidebar-enter-from .zf-admin-sidebar__panel,
.zf-admin-sidebar-leave-to .zf-admin-sidebar__panel {
  transform: translateX(-100%);
}
</style>
