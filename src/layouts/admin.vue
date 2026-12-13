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
        @search-select="handleSearchSelect"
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

  <el-tour
    v-model="searchTourVisible"
    :close-on-press-escape="false"
    :scroll-into-view-options="{ behavior: 'instant', block: 'nearest' }"
    :content-style="{ width: 'min(360px, calc(100vw - 32px))' }"
  >
    <el-tour-step
      :target="searchTourTarget"
      :title="searchTourTitle"
      :next-button-props="{ children: '知道了' }"
    />
    <template #indicators><span /></template>
  </el-tour>

  <AdminUpdateDialog
    v-model="updateDialogVisible"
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
import { useEventBus } from '@vueuse/core'
import { openPage } from '~/utils'
import useAdminLayout from '~/composables/admin/layout/admin-layout'
import {
  buildAdminMenuGroups,
  markAdminMenuByProAuthorization,
} from '~/composables/admin/layout/admin-menu'
import {
  adminSearchSelection,
  type AdminSearchTarget,
} from '~/composables/admin/layout/admin-search'
import { getExtensionContributions } from '~/extensions/registry'

import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import useCustomCode from '~/composables/useCustomCode'
import {
  loadSecurityConfigReq,
  loadSiteConfigReq,
  loadViewConfigReq,
} from '~/api/admin/admin-setting'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import {
  ELEMENT_PLUS_FORM_ITEM_LABEL_SELECTOR,
  getElementPlusFormItem,
} from '~/utils/element-plus-form'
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
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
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
    updateInfo.value?.updateAvailable &&
    latestVersion &&
    dismissedUpdateNoticeVersion.value !== latestVersion &&
    !updateNoticeClosed.value
  )
})

const adminVersion = computed(() => {
  const currentVersion = updateInfo.value?.currentVersion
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
  updateDialogVisible.value = true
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

const searchTourVisible = ref(false)
const searchTourTarget = shallowRef<HTMLElement | undefined>()
const searchTourTitle = ref('')

const closeSearchTour = () => {
  searchTourVisible.value = false
}

useModalLayerRegistration(searchTourVisible, {
  source: 'admin-search-tour',
  onEscape: closeSearchTour,
})
useDialogBackClose({ visible: () => searchTourVisible.value, close: closeSearchTour })

const SEARCH_HEADING_SELECTOR = 'h2, h3'
const SEARCH_LABEL_SELECTOR = `[data-admin-search-field], [data-setting-item-title], h2, h3, h4, label, ${ELEMENT_PLUS_FORM_ITEM_LABEL_SELECTOR}`
const SEARCH_SECTION_SELECTOR = '[data-admin-search-section], section'

const normalizeSearchTargetText = (value: string) =>
  value.replace(/\s+/g, '').replace(/^\*/, '').toLocaleLowerCase()

const findSearchLabel = (
  root: Element,
  label: string,
  selector: string
): HTMLElement | undefined => {
  const normalizedLabel = normalizeSearchTargetText(label)
  const candidates = Array.from(root.querySelectorAll(selector)).filter(
    (candidate): candidate is HTMLElement =>
      candidate instanceof HTMLElement && candidate.getClientRects().length > 0
  )
  const getText = (candidate: HTMLElement) => normalizeSearchTargetText(candidate.textContent || '')
  return (
    candidates.find(
      (candidate) =>
        candidate.dataset.adminSearchField === label || getText(candidate) === normalizedLabel
    ) || candidates.find((candidate) => getText(candidate).startsWith(normalizedLabel))
  )
}

const resolveSearchContainer = (element: HTMLElement): Element =>
  element.closest('[data-admin-search-field]') ||
  getElementPlusFormItem(element) ||
  element.closest('[data-setting-item]') ||
  (element.matches(SEARCH_HEADING_SELECTOR) ? element.closest(SEARCH_SECTION_SELECTOR) : null) ||
  (element.matches('h4, label') ? element.parentElement : null) ||
  element

const findSearchElement = (root: Element, target: AdminSearchTarget): Element | null => {
  const contextHeading = target.context
    ? findSearchLabel(root, target.context, SEARCH_HEADING_SELECTOR)
    : null
  const scopes = [contextHeading?.closest(SEARCH_SECTION_SELECTOR), root].filter(
    (scope): scope is Element => Boolean(scope)
  )
  const selectors =
    target.type === 'section'
      ? [SEARCH_HEADING_SELECTOR, SEARCH_LABEL_SELECTOR]
      : [SEARCH_LABEL_SELECTOR]

  for (const scope of scopes) {
    for (const selector of selectors) {
      const label = findSearchLabel(scope, target.focus, selector)
      if (label) return resolveSearchContainer(label)
    }
  }
  return null
}

const reducedMotion = usePreferredReducedMotion()
const SEARCH_LOCATE_TIMEOUT_MS = 2000
const SEARCH_ANCHOR_SETTLE_MS = 300
const SEARCH_REVEAL_RECHECK_MS = 450
let searchLocateRequestId = 0
let searchLocateFrame = 0
let searchRevealTimer: ReturnType<typeof setTimeout> | undefined

const clearSearchTarget = () => {
  searchLocateRequestId += 1
  cancelAnimationFrame(searchLocateFrame)
  clearTimeout(searchRevealTimer)
  closeSearchTour()
  searchTourTarget.value = undefined
}

watch(() => route.fullPath, clearSearchTarget)
onBeforeUnmount(clearSearchTarget)

const focusSearchTarget = (target: AdminSearchTarget) => {
  const requestId = ++searchLocateRequestId
  const deadline = performance.now() + SEARCH_LOCATE_TIMEOUT_MS
  let anchorSeenAt = 0
  const reveal = (element: HTMLElement, block: 'start' | 'center' | 'end' | 'nearest') => {
    const showTarget = () => {
      if (requestId !== searchLocateRequestId || !element.isConnected) return
      element.scrollIntoView({ behavior: 'instant', block })
      searchTourTarget.value = element
      searchTourTitle.value = target.title
      searchTourVisible.value = true
    }
    if (reducedMotion.value === 'reduce') {
      showTarget()
      return
    }
    element.scrollIntoView({ behavior: 'smooth', block })
    searchRevealTimer = setTimeout(showTarget, SEARCH_REVEAL_RECHECK_MS)
  }
  const tryFocus = () => {
    if (requestId !== searchLocateRequestId) return
    const root = document.querySelector('.zf-admin-body')
    if (!root) return
    const escapedFocus = CSS.escape(target.focus)
    const element =
      target.focus === 'page'
        ? root.firstElementChild
        : target.type === 'tab'
          ? root.querySelector(`#tab-${escapedFocus}, [data-admin-search-target="${escapedFocus}"]`)
          : findSearchElement(root, target)

    if (element instanceof HTMLElement) {
      reveal(element, target.focus === 'page' ? 'start' : 'center')
      return
    }
    const now = performance.now()
    const anchor =
      target.anchors
        ?.map((focus) => findSearchElement(root, { ...target, focus }))
        .find((candidate): candidate is HTMLElement => candidate instanceof HTMLElement) ?? null
    if (!(anchor instanceof HTMLElement)) {
      anchorSeenAt = 0
    } else {
      if (!anchorSeenAt) anchorSeenAt = now
      if (now - anchorSeenAt >= SEARCH_ANCHOR_SETTLE_MS) {
        reveal(anchor, 'center')
        return
      }
    }
    if (now < deadline) {
      searchLocateFrame = requestAnimationFrame(tryFocus)
      return
    }

    const fallback =
      anchor ||
      (target.tab &&
        root.querySelector(
          `#tab-${CSS.escape(target.tab)}, [data-admin-search-target="${CSS.escape(target.tab)}"]`
        )) ||
      root.firstElementChild
    if (fallback instanceof HTMLElement) reveal(fallback, 'center')
  }
  tryFocus()
}

const { emit: emitSearchSelection } = useEventBus(adminSearchSelection)
const handleSearchSelect = async (target: AdminSearchTarget) => {
  clearSearchTarget()
  const query = target.tab ? { tab: target.tab } : {}
  await router.push({ path: target.path, query })
  emitSearchSelection(target)
  await nextTick()
  focusSearchTarget(target)
}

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
    updateDialogVisible.value = true
    if (!updateInfo.value && !updateLoading.value) {
      checkUpdate(false)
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
