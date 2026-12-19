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
    <AdminConfigLoadError
      v-else-if="loadError"
      :title="PAGE_TITLE"
      :refresh="loadError === 'refresh'"
      @retry="retryLoad"
    />
    <AdminSettingLayout
      v-else
      show-save-button
      show-reset-button
      :save-loading="saving"
      :save-dirty="dirty"
      :save-error-count="(directLinkSectionRef?.errorCount ?? 0) + validation.errorCount.value"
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
          :saved="saved"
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
import AdminConfigLoadError from '~/components/admin/shared/AdminConfigLoadError.vue'
import useAdminSettingsForm from '~/composables/admin/useAdminSettingsForm'
import { changedFields } from '~/composables/admin/useSnapshotDirty'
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
import type { LinkLimitInfo, LinkSettingFields } from '~/types/admin-setting'
import { inIntegerRange } from '~/composables/admin/settingValidation'
import useSaveValidation from '~/composables/admin/useSaveValidation'

const globalConfigStore = useGlobalConfigStore()
const PAGE_TITLE = '直/短链设置'

const { clientIp } = useClientInfo()

const directLinkSectionRef = ref<InstanceType<typeof DirectLinkSection>>()
const showLinkLimitInfo = ref(false)
const linkLimitInfoList = ref<LinkLimitInfo[]>([])

const siteSetting = reactive<LinkSettingFields>({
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
  recordDirectLinkDownloadLog: true,
  recordShortLinkDownloadLog: true,
  recordProxyDownloadLog: true,
  recordFrontendDownloadLog: true,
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

const siteBaseConfig = ref<{ forceBackendAddress?: string }>({})
const {
  loading: loadingConfig,
  saving,
  dirty,
  getSaved,
  loadError,
  retryLoad,
  resetToSaved,
  handleSave,
  saved,
} = useAdminSettingsForm({
  draft: () => siteSetting,
  successMessage: '直/短链设置已保存',
  load: async () => {
    const [link, site] = await Promise.all([loadLinkConfigReq(), loadSiteConfigReq()])
    Object.assign(siteSetting, link.data)
    siteBaseConfig.value = site.data
  },
  validate: async () =>
    validation.validate() && (await directLinkSectionRef.value?.validate()) === true,
  afterReset: () => validation.reset(),
  save: (saved, reload) => updateLinkSettingReq(changedFields(siteSetting, saved), reload),
})

const activeLimit = computed(() => {
  const { linkLimitSecond, linkDownloadLimit } = saved.value ?? {}
  return linkLimitSecond && linkDownloadLimit ? { linkLimitSecond, linkDownloadLimit } : null
})

const fieldChanges = useSettingFieldChanges(siteSetting, getSaved, LINK_ROW_FIELDS)
const validation = useSaveValidation<'rateLimit' | 'linkExpireTimes'>(() => {
  const errors: Partial<Record<'rateLimit' | 'linkExpireTimes', string>> = {}
  const update = changedFields(siteSetting, saved.value ?? siteSetting)
  for (const key of ['linkLimitSecond', 'linkDownloadLimit'] as const) {
    const value = update[key]
    if (key in update && !inIntegerRange(value, 0, 2147483647)) {
      errors.rateLimit = '统计时长和请求次数必须为 0 到 2147483647 之间的整数。'
    }
  }
  if (
    update.linkExpireTimes?.some(
      (item) =>
        !Number.isInteger(item?.seconds) || (item.seconds !== -1 && !(Number(item.seconds) > 0))
    )
  ) {
    errors.linkExpireTimes = '短链有效期必须为正整数秒或永久。'
  }
  return errors
})

const { sectionChanged } = provideLinkFieldChanges({
  rowError: (name) =>
    name === 'rateLimit' || name === 'linkExpireTimes' ? validation.errorOf(name) : '',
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
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 直/短链设置
</route>
