<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="siteSettingLoading"
      :groups="[{ fields: 3, rows: ['panel', 'block'] }, { fields: 1 }]"
      save-bar
    >
      <AdminPageHeader :title="PAGE_TITLE" />
    </AdminSettingSkeleton>

    <AdminSettingLayout
      v-else-if="siteSetting"
      show-save-button
      show-reset-button
      :save-loading="saveLoading"
      :save-dirty="dirty"
      :save-error-count="validation.errorCount.value"
      :locate-error="locateError"
      save-button-text="保存基础设置"
      @reset="resetToSaved"
      @save="handleSave"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <el-form :size="globalConfigStore.adminForm.size" class="space-y-8" @submit.prevent>
        <SiteBrandSection
          v-model:config="siteSetting"
          v-model:scene="scene"
          :error-of="validation.errorOf"
          class="scroll-mt-16"
        />
        <NetworkTopologySection
          v-model:config="siteSetting"
          :server-address="serverAddress"
          :server-headers="serverHeaders"
          :front-detect-server-address="frontDetectServerAddress"
          :probe-state="networkProbeState"
          class="scroll-mt-16"
        />
      </el-form>
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import { useEventBus } from '@vueuse/core'
import { adminSearchSelection } from '~/composables/admin/layout/admin-search'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import SiteBrandSection from '~/pages/admin/site-setting/components/SiteBrandSection.vue'
import NetworkTopologySection from '~/pages/admin/site-setting/components/NetworkTopologySection.vue'

import {
  loadSiteConfigReq,
  updateSiteSettingReq,
  getServerAddressReq,
  getServerHeadersReq,
} from '~/api/admin/admin-setting'
import { loadStorageListReq } from '~/api/admin/admin-storage'
import { getUserListReq } from '~/api/admin/admin-user'
import useGlobalConfigStore from '~/stores/global-config'
import MessageBox from '~/components/messageBox/messageBox'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import useSaveValidation, { focusFirstSettingError } from '~/composables/admin/useSaveValidation'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import { getScrollBehavior } from '~/utils/motion'
import type { SiteConfigVO } from '~/types/admin-setting'
import type { SiteAppearanceField, SiteAppearanceScene } from './site-setting/site-fields'

const PAGE_TITLE = '基础设置'

const toast = useToast()
const router = useRouter()
const route = useRoute()
const globalConfigStore = useGlobalConfigStore()

const scene = ref<SiteAppearanceScene>('home')
const loginFields = new Set(['登录页版权', '登录页显示备案号'])
const homeFields = new Set([
  '首页 Logo',
  '首页 Logo 跳转链接',
  '首页 Logo 打开方式',
  '页头布局',
  '根目录名称',
  '首页版权',
])

const adminFields = new Set(['管理后台', 'Logo 跳转首页', '版本更新提示'])
const sharedFields = new Set(['站点图标', '站点名称', 'ICP 备案号', '备案跳转链接'])

useEventBus(adminSearchSelection).on(({ path, focus }) => {
  if (path !== '/admin/site-setting') return
  if (loginFields.has(focus)) scene.value = 'login'
  else if (adminFields.has(focus)) scene.value = 'admin'
  else if (homeFields.has(focus) || (scene.value === 'admin' && sharedFields.has(focus))) {
    scene.value = 'home'
  }
})

const siteSettingLoading = ref(true)
const saveLoading = ref(false)

const siteSetting = ref<SiteConfigVO>({
  siteName: '',
  siteHomeName: '',
  siteHomeLogo: '',
  siteHomeLogoLink: '',
  siteHomeLogoTargetMode: '_blank',
  headerLayout: 'dual',
  faviconUrl: '',
  icp: '',
  icpLink: '',
  loginShowIcp: true,
  loginCopyright: '',
  homeCopyright: '',
  forceBackendAddress: '',
  frontDomain: '',
  siteAdminLogoTargetMode: '_blank',
  siteAdminVersionOpenChangeLog: true,
  authCode: null,
})

const { dirty, markSaved, getSaved, hasSaved } = useSnapshotDirty(() => siteSetting.value, {
  paused: siteSettingLoading,
})

const validation = useSaveValidation<SiteAppearanceField>(() => {
  const errors: Partial<Record<SiteAppearanceField, string>> = {}
  if (!siteSetting.value.siteName) errors.siteName = '请输入站点名称'
  const favicon = siteSetting.value.faviconUrl
  if (favicon && !/^(https?:\/\/|data:image\/|\/)/.test(favicon.trim())) {
    errors.faviconUrl = '请输入 HTTP(S) 图片地址、站内路径或 Base64 图片，也可上传文件。'
  }
  return errors
})

watch(
  [() => route.hash, hasSaved],
  async ([hash, loaded]) => {
    if (loaded && hash === '#site-setting-compliance') {
      if (scene.value === 'admin') {
        scene.value = 'home'
        await nextTick()
      }
      document.getElementById('site-setting-compliance')?.scrollIntoView({
        behavior: getScrollBehavior(),
        block: 'nearest',
      })
    }
  },
  { flush: 'post' }
)

const serverAddress = ref('')
const serverHeaders = ref('')
const networkProbeState = ref<'ready' | 'loading' | 'failed'>('loading')

const frontDetectServerAddress = computed(() => {
  const address = globalConfigStore.serverAddress || ''
  return address.endsWith('/') ? address.slice(0, -1) : address
})

const loadNetworkInfo = async () => {
  networkProbeState.value = 'loading'
  try {
    const [addrRes, headersRes] = await Promise.allSettled([
      getServerAddressReq(),
      getServerHeadersReq(),
    ])
    if (addrRes.status === 'fulfilled') {
      serverAddress.value = (addrRes.value.data as string) || ''
      networkProbeState.value = 'ready'
    } else {
      networkProbeState.value = 'failed'
    }
    if (headersRes.status === 'fulfilled') {
      serverHeaders.value = (headersRes.value.data as string) || ''
    }
    console.log('[AdminSiteSetting] 网络探测信息加载成功')
  } catch (err) {
    networkProbeState.value = 'failed'
    console.error('[AdminSiteSetting] 加载网络诊断信息失败:', err)
  }
}

const loadData = async () => {
  siteSettingLoading.value = true
  try {
    const res = await loadSiteConfigReq()
    const data = (res.data || {}) as SiteConfigVO

    // 授权码由独立接口管理；置 null 避免覆盖
    data.authCode = null

    data.siteAdminLogoTargetMode ||= '_blank'
    data.siteHomeLogoTargetMode ||= '_blank'
    if (data.siteAdminVersionOpenChangeLog == null) {
      data.siteAdminVersionOpenChangeLog = true
    }
    if (data.loginShowIcp == null) {
      data.loginShowIcp = true
    }

    siteSetting.value = { ...siteSetting.value, ...data }
    markSaved()

    console.log('[AdminSiteSetting] 站点基础配置加载成功')
  } catch (err) {
    console.error('[AdminSiteSetting] 加载基础配置失败:', err)
    toast.error('加载站点基础配置失败，请刷新重试')
  } finally {
    siteSettingLoading.value = false
  }
}

const resetToSaved = () => {
  const saved = getSaved()
  if (!saved) return
  siteSetting.value = saved
  validation.reset()
  toast.info('已恢复为保存前状态')
  console.log('[AdminSiteSetting] 回滚至保存前状态快照')
}

const locateError = () => {
  if (scene.value === 'admin') scene.value = 'home'
  focusFirstSettingError()
}

const handleSave = async () => {
  if (saveLoading.value) return
  if (!validation.validate()) {
    if (scene.value === 'admin') scene.value = 'home'
    return
  }

  saveLoading.value = true
  try {
    siteSetting.value.authCode = null

    await updateSiteSettingReq(siteSetting.value)
    await loadData()
    toast.success('基础设置保存成功')
    console.log('[AdminSiteSetting] 基础设置保存成功')
  } catch (err) {
    console.error('[AdminSiteSetting] 保存基础配置失败:', err)
  } finally {
    saveLoading.value = false
  }
}

const checkAdminStoragePermission = async () => {
  try {
    const storageRes = await loadStorageListReq({})
    const storageSize = storageRes.data?.length || 0
    if (storageSize > 0) {
      const userRes = await getUserListReq({ hideDisabledStorage: true })
      const users = userRes.data || []
      const adminUser = users.find((item: any) => item.id === 1)
      if (
        adminUser &&
        (!adminUser.userStorageSourceList || adminUser.userStorageSourceList.length === 0)
      ) {
        MessageBox.confirm(
          `检测到系统中有 ${storageSize} 个存储源，但尚未给管理员分配任何存储源，是否前往配置？（不配置将无法访问存储源）`,
          '分配管理员存储源',
          {
            confirmButtonText: '前往配置',
            cancelButtonText: '稍后处理',
            type: 'warning',
          }
        )
          .then(() => {
            router.push('/admin/user-list')
          })
          .catch(() => {})
      }
    }
  } catch (err) {
    console.warn('[AdminSiteSetting] 检查管理员存储源分配失败:', err)
  }
}

useUnsavedChangesGuard(dirty, {
  saving: saveLoading,
  loading: siteSettingLoading,
  save: () => handleSave(),
})

onMounted(() => {
  loadData()
  loadNetworkInfo()
  checkAdminStoragePermission()
})
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 基础设置
</route>
