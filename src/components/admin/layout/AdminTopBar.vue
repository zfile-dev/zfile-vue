<template>
  <header
    class="relative flex h-14 shrink-0 items-center border-b border-border-light bg-surface transition-colors duration-300"
  >
    <div class="flex items-center px-4 sm:px-6 lg:hidden">
      <button
        type="button"
        class="-m-2.5 p-2.5 text-secondary hover:text-primary"
        @click="$emit('open-sidebar')"
      >
        <span class="sr-only">打开侧边栏</span>
        <i-heroicons-bars-3 class="h-6 w-6" aria-hidden="true" />
      </button>
    </div>

    <button
      type="button"
      class="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center rounded-zf-md p-1 transition-colors duration-200 hover:bg-zf-hover lg:hidden"
      @click="openHomePage"
    >
      <span class="sr-only">打开首页</span>
      <img class="h-7 w-auto" :src="logoBasic" alt="ZFile" />
    </button>

    <div class="hidden items-center pl-5 lg:flex lg:flex-1">
      <el-tooltip
        :content="isCollapsed ? '展开侧边栏' : '收起侧边栏'"
        placement="bottom"
        :show-after="500"
      >
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--md text-placeholder hover:text-secondary"
          :aria-label="isCollapsed ? '展开侧边栏' : '收起侧边栏'"
          @click="$emit('toggle-collapse')"
        >
          <i-heroicons-bars-3-bottom-left v-if="!isCollapsed" class="h-5 w-5" aria-hidden="true" />
          <i-heroicons-bars-3-bottom-right v-else class="h-5 w-5" aria-hidden="true" />
        </button>
      </el-tooltip>
    </div>

    <div class="ml-auto flex items-center gap-1 pr-4 sm:pr-6 lg:pr-8">
      <AdminCommandSearch :menu-groups="menuGroups" @select="$emit('search-select', $event)" />

      <div class="hidden lg:block">
        <button
          v-if="diagnosticPill"
          type="button"
          class="mr-1 inline-flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors duration-200"
          :class="diagnosticPill.tone"
          :aria-label="`系统诊断：${diagnosticPill.label}`"
          data-testid="admin-system-diagnostic-trigger"
          @click="openSystemDiagnostic"
        >
          <span class="h-2 w-2 rounded-full" :class="diagnosticPill.dot" aria-hidden="true" />
          {{ diagnosticPill.label }}
        </button>
        <el-tooltip v-else content="系统诊断" placement="bottom" :show-after="500">
          <button
            type="button"
            class="zf-icon-btn zf-icon-btn--lg text-primary"
            aria-label="系统诊断"
            data-testid="admin-system-diagnostic-trigger"
            @click="openSystemDiagnostic"
          >
            <i-heroicons-wrench-screwdriver class="h-5 w-5" aria-hidden="true" />
          </button>
        </el-tooltip>
      </div>

      <DarkModeToggle />

      <div class="mx-1.5 h-5 w-px bg-border-light" aria-hidden="true" />

      <AdminAccountDropdown
        :username="username"
        :nickname="nickname"
        :download-system-log-loading="systemLogDownloading"
        @system-diagnostic="openSystemDiagnostic"
        @download-system-logs="downloadSystemLogs"
        @logout="$emit('logout')"
      />
    </div>
  </header>

  <SystemDiagnosticDialog
    v-model="systemDiagnosticVisible"
    @status-change="handleDiagnosticStatusChange"
  />
</template>

<script setup lang="ts">
import AdminAccountDropdown from '~/components/admin/layout/AdminAccountDropdown.vue'
import AdminCommandSearch from '~/components/admin/layout/AdminCommandSearch.vue'
import SystemDiagnosticDialog from '~/components/admin/layout/SystemDiagnosticDialog.vue'
import type { DiagnosticStatus } from '~/api/admin/admin-diagnostic'
import type { AdminSearchTarget } from '~/composables/admin/layout/admin-search'
import { loadSiteConfigReq } from '~/api/admin/admin-setting'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import useSystemLogDownload from '~/composables/admin/useSystemLogDownload'
import zfileBasicLogo from '~/assets/icons/zfile-basic.svg'
import { openPage } from '~/utils'

defineProps<{
  isCollapsed: boolean
  username: string
  nickname: string
  menuGroups: Array<{
    title: string
    items: Array<{ name: string; href: string }>
  }>
}>()

defineEmits<{
  'open-sidebar': []
  'toggle-collapse': []
  logout: []
  'search-select': [target: AdminSearchTarget]
}>()

const logoBasic = computed(() => zfileBasicLogo)
const systemDiagnosticVisible = ref(false)
const diagnosticStatus = ref<DiagnosticStatus | null>(null)
const diagnosticIssueCount = ref(0)

const diagnosticPill = computed(() => {
  if (diagnosticStatus.value === 'FAILED') {
    return {
      label: `${diagnosticIssueCount.value} 项异常`,
      tone: 'zf-tone--danger',
      dot: 'bg-danger',
    }
  }
  if (diagnosticStatus.value === 'WARNING') {
    return {
      label: `${diagnosticIssueCount.value} 项需关注`,
      tone: 'zf-tone--warning',
      dot: 'bg-warning',
    }
  }
  return null
})

const handleDiagnosticStatusChange = (status: DiagnosticStatus, issueCount: number) => {
  diagnosticStatus.value = status
  diagnosticIssueCount.value = issueCount
}
const { downloading: systemLogDownloading, downloadSystemLogs } = useSystemLogDownload({
  source: 'AdminTopBar',
})

const { configData: siteConfig } = useAdminConfigPage(loadSiteConfigReq, undefined, undefined, {
  cacheKey: 'admin-config-site',
})

const openSystemDiagnostic = () => {
  systemDiagnosticVisible.value = true
}

const openHomePage = () => {
  if (siteConfig.value?.siteAdminLogoTargetMode === '_self') {
    window.location.href = '/'
  } else {
    openPage('/')
  }
}
</script>
