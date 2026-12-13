<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="loadingConfig"
      :groups="[
        { rows: ['switch', 'input'] },
        { rows: ['switch', 'block'] },
        { rows: ['block', 'input'] },
        { rows: 3 },
      ]"
      save-bar
    >
      <AdminPageHeader :title="PAGE_TITLE" />
      <AdminSettingAnchorNav :items="anchorNavItems" />
    </AdminSettingSkeleton>

    <AdminSettingLayout
      v-show="!loadingConfig"
      :show-save-button="!loadingConfig"
      show-reset-button
      :save-loading="saving"
      :save-dirty="dirty"
      :save-error-count="directLinkSectionRef?.errorCount ?? 0"
      save-button-text="保存直/短链设置"
      @reset="resetToSaved"
      @save="handleSave"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <AdminSettingAnchorNav :items="anchorNavItems" />

      <div class="space-y-8">
        <DirectLinkSection
          ref="directLinkSectionRef"
          v-model:config="siteSetting"
          :server-address="serverAddress"
          class="scroll-mt-16"
        />

        <ShortLinkSection
          v-model:config="siteSetting"
          :server-address="serverAddress"
          class="scroll-mt-16"
        />

        <RefererDefenseSection
          v-model:config="siteSetting"
          :server-address="serverAddress"
          class="scroll-mt-16"
        />

        <RateLimiterSection
          v-model:config="siteSetting"
          :client-ip="clientIp"
          class="scroll-mt-16"
          @open-stats="openLinkLimitInfo"
        />

        <ActiveContentPreviewSection v-model:config="siteSetting" class="scroll-mt-16" />

        <DownloadAuditSection v-model:config="siteSetting" class="scroll-mt-16" />
      </div>
    </AdminSettingLayout>

    <ZDialog
      v-slot="{ fullscreen }"
      v-model="showLinkLimitInfo"
      show-full-btn
      close-on-click-modal
      append-to-body
      title="直链和短链请求统计"
      size="md"
      dialog-class="zf-dialog-max-w-95"
      :show-footer="false"
    >
      <div class="mb-4 text-xs text-secondary">
        <span v-if="activeLimit"
          >每个 IP 每 {{ activeLimit.linkLimitSecond }} 秒最多请求
          {{ activeLimit.linkDownloadLimit }} 次。</span
        >
        <span v-else>当前未限制请求频率。</span>
        统计窗口结束后自动清除记录。
        <el-button type="primary" link size="small" class="ml-2" @click="loadLinkLimitInfo">
          <i-heroicons-arrow-path class="mr-1 h-3.5 w-3.5" /> 刷新记录
        </el-button>
      </div>

      <el-table
        :data="linkLimitInfoList"
        :max-height="fullscreen ? undefined : 400"
        border
        stripe
        size="small"
      >
        <el-table-column prop="key" label="客户端 IP" min-width="140">
          <template #default="{ row }">
            <span class="font-mono">{{ row.key }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="value" label="请求次数" width="100" align="center">
          <template #default="{ row }">
            <span
              :class="[
                activeLimit && row.value > activeLimit.linkDownloadLimit
                  ? 'font-bold text-danger'
                  : 'text-regular',
              ]"
            >
              {{ row.value }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="ttl" label="剩余统计区间" width="120" align="center">
          <template #default="{ row }"> {{ (row.ttl / 1000).toFixed(1) }} 秒 </template>
        </el-table-column>
        <el-table-column prop="expiredTime" label="到期时间" min-width="160"></el-table-column>
        <template #empty>
          <ZEmptyState illustration="log" label="暂无活跃下载记录" compact />
        </template>
      </el-table>
    </ZDialog>
  </div>
</template>

<script setup lang="ts">
import LinkIcon from '~icons/heroicons/link'
import QrCodeIcon from '~icons/heroicons/qr-code'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import ClockIcon from '~icons/heroicons/clock'
import CodeBracketIcon from '~icons/heroicons/code-bracket'
import ClipboardDocumentListIcon from '~icons/heroicons/clipboard-document-list'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import DirectLinkSection from './setting/components/DirectLinkSection.vue'
import ShortLinkSection from './setting/components/ShortLinkSection.vue'
import RefererDefenseSection from './setting/components/RefererDefenseSection.vue'
import RateLimiterSection from './setting/components/RateLimiterSection.vue'
import DownloadAuditSection from './setting/components/DownloadAuditSection.vue'
import ActiveContentPreviewSection from './setting/components/ActiveContentPreviewSection.vue'
import AdminSettingAnchorNav from '~/components/admin/shared/AdminSettingAnchorNav.vue'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import {
  provideLinkFieldChanges,
  LINK_ROW_FIELDS,
  LINK_SECTION_HUES,
  LINK_SECTION_ROWS,
} from './setting/link-fields'

import {
  getLinkLimitInfoReq,
  loadLinkConfigReq,
  loadSiteConfigReq,
  updateLinkSettingReq,
} from '~/api/admin/admin-setting'
import useGlobalConfigStore from '~/stores/global-config'
import useClientInfo from '~/composables/admin/useClientInfo'
import type { LinkLimitInfo } from '~/types/admin-setting'
import type { DirectLinkConfigModel } from './setting/components/DirectLinkSection.vue'
import type { ShortLinkConfigModel } from './setting/components/ShortLinkSection.vue'
import type { RefererConfigModel } from './setting/components/RefererDefenseSection.vue'
import type { RateLimiterConfigModel } from './setting/components/RateLimiterSection.vue'
import type { ActiveContentPreviewConfigModel } from './setting/components/ActiveContentPreviewSection.vue'

interface LinkSettingPageConfig
  extends
    DirectLinkConfigModel,
    ShortLinkConfigModel,
    RefererConfigModel,
    RateLimiterConfigModel,
    ActiveContentPreviewConfigModel {
  recordDownloadLog: boolean
  recordShortLinkLog: boolean
  recordDirectLinkLog: boolean
  recordBatchDownloadLog: boolean
  recordPreviewLog: boolean
  [key: string]: any
}

const globalConfigStore = useGlobalConfigStore()
const PAGE_TITLE = '直/短链设置'

const toast = useToast()
const { clientIp } = useClientInfo()

const loadingConfig = ref(false)
const saving = ref(false)
const directLinkSectionRef = ref<InstanceType<typeof DirectLinkSection>>()
const showLinkLimitInfo = ref(false)
const linkLimitInfoList = ref<LinkLimitInfo[]>([])

const siteSetting = reactive<LinkSettingPageConfig>({
  showPathLink: true,
  directLinkPrefix: 'directlink',
  showShortLink: true,
  linkExpireTimes: [
    { value: 1, unit: 'd', seconds: 86400 },
    { value: 7, unit: 'd', seconds: 604800 },
    { value: 1, unit: 'forever', seconds: -1 },
  ],
  refererType: 'off',
  refererAllowEmpty: true,
  refererValue: '',
  linkLimitSecond: 0,
  linkDownloadLimit: 0,
  recordDownloadLog: true,
  recordShortLinkLog: true,
  recordDirectLinkLog: true,
  recordBatchDownloadLog: true,
  recordPreviewLog: true,
  allowActiveContentPreview: false,
})

const anchorItems = [
  { id: 'link-setting-direct', label: '直链', icon: LinkIcon },
  { id: 'link-setting-short', label: '短链', icon: QrCodeIcon },
  { id: 'link-setting-referer', label: '防盗链', icon: ShieldCheckIcon },
  { id: 'link-setting-rate-limit', label: '下载限流', icon: ClockIcon },
  { id: 'link-setting-active-content', label: '可执行内容', icon: CodeBracketIcon },
  { id: 'link-setting-download-log', label: '下载日志', icon: ClipboardDocumentListIcon },
]

const siteBaseConfig = ref<Record<string, any>>({})
const { dirty, markSaved, getSaved } = useSnapshotDirty(() => siteSetting, {
  paused: loadingConfig,
})

const activeLimit = computed(() => {
  const saved = getSaved()
  return saved?.linkLimitSecond && saved.linkDownloadLimit ? saved : null
})

const fieldChanges = useSettingFieldChanges(siteSetting, getSaved, LINK_ROW_FIELDS)
const { sectionChanged } = provideLinkFieldChanges({
  rowState: fieldChanges.rowBinding,
  sections: LINK_SECTION_ROWS,
  rowVisible: (name) =>
    (name !== 'refererAllowEmpty' && name !== 'refererValue') || siteSetting.refererType !== 'off',
})

const anchorNavItems = computed(() =>
  anchorItems.map((item) => ({
    ...item,
    hue: LINK_SECTION_HUES[item.id],
    changed: sectionChanged(item.id) > 0,
  }))
)

const serverAddress = computed(() => {
  const address = siteBaseConfig.value?.forceBackendAddress || globalConfigStore.serverAddress || ''
  return address.endsWith('/') ? address : `${address}/`
})

const loadLinkLimitInfo = () => {
  getLinkLimitInfoReq().then((res) => {
    linkLimitInfoList.value = res.data
  })
}

const openLinkLimitInfo = () => {
  loadLinkLimitInfo()
  showLinkLimitInfo.value = true
}

const loadAllData = async () => {
  loadingConfig.value = true
  try {
    const [linkRes, siteRes] = await Promise.all([loadLinkConfigReq(), loadSiteConfigReq()])
    Object.assign(siteSetting, linkRes.data || {})
    siteBaseConfig.value = siteRes.data || {}
    markSaved()
    console.log('[AdminLinkSetting] 直/短链配置加载完成')
  } catch (err) {
    console.error('[AdminLinkSetting] 加载配置失败:', err)
  } finally {
    loadingConfig.value = false
  }
}

const resetToSaved = () => {
  const saved = getSaved()
  if (!saved) return
  Object.assign(siteSetting, saved)
  toast.info('已恢复为保存前状态')
  console.log('[AdminLinkSetting] 已回滚配置至快照')
}

const handleSave = async () => {
  if (saving.value) return
  saving.value = true
  if ((await directLinkSectionRef.value?.validate()) === false) {
    saving.value = false
    return
  }
  try {
    await updateLinkSettingReq(siteSetting)
    await loadAllData()
    toast.success('直/短链设置已保存')
    console.log('[AdminLinkSetting] 直/短链设置保存成功')
  } catch (err) {
    console.error('[AdminLinkSetting] 保存设置失败:', err)
  } finally {
    saving.value = false
  }
}

useUnsavedChangesGuard(dirty, { saving: saving, loading: loadingConfig, save: () => handleSave() })

onMounted(() => {
  loadAllData()
})
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 直/短链设置
</route>
