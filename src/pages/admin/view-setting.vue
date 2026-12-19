<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="siteSettingLoading && !siteSetting"
      :groups="[{ rows: ['panel', 'switch', 'switch', 'switch'] }, { rows: ['panel'] }]"
      save-bar
    >
      <AdminPageHeader :title="PAGE_TITLE" />
      <div class="min-w-0">
        <el-skeleton-item v-if="isMobile" variant="button" class="!h-10 !w-full" />
        <ZFilterSegment
          v-else
          :model-value="activeTab"
          :options="tabOptions"
          :responsive="false"
          aria-label="切换显示设置分区"
        />
      </div>
    </AdminSettingSkeleton>

    <div v-else-if="refreshFailed || (!siteSetting && configError)" class="space-y-6">
      <AdminPageHeader :title="PAGE_TITLE" />
      <AdminConfigLoadError title="显示配置" :refresh="refreshFailed" @retry="retryLoad" />
    </div>

    <AdminSettingLayout
      v-else-if="siteSetting"
      show-save-button
      show-reset-button
      :save-loading="saveLoading"
      :save-dirty="dirty"
      :save-error-count="validation.errorCount.value"
      :locate-error="locateError"
      save-button-text="保存显示设置"
      @reset="handleReset"
      @save="handleSave"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <div class="min-w-0">
        <el-select
          v-if="isMobile"
          :model-value="activeTab"
          size="large"
          :data-admin-search-target="activeTab"
          aria-label="切换显示设置分区"
          @change="switchTab"
        >
          <template #label="{ label }"
            ><span class="flex w-full items-center gap-2"
              ><component
                :is="tabOptions[tabIndex(activeTab)]?.icon"
                class="h-4 w-4 text-zp"
                aria-hidden="true"
              />{{ label
              }}<span class="ml-auto text-xs text-secondary"
                >{{ tabIndex(activeTab) + 1 }} / {{ tabs.length }}</span
              ></span
            ></template
          >
          <el-option
            v-for="tab in tabOptions"
            :key="tab.value"
            :value="tab.value"
            :label="tab.label"
          >
            <span class="flex h-full items-center gap-2"
              ><component :is="tab.icon" class="h-4 w-4" aria-hidden="true" />{{ tab.label
              }}<span v-if="tab.dot" :class="['status-dot-sm ml-auto', tab.dot]"></span
              ><span v-if="tab.dotLabel" class="text-xs text-secondary">{{
                tab.dotLabel
              }}</span></span
            ></el-option
          ></el-select
        >
        <ZFilterSegment
          v-else
          :model-value="activeTab"
          :options="tabOptions"
          :responsive="false"
          aria-label="切换显示设置分区"
          @change="switchTab"
        />
      </div>

      <div class="relative">
        <Transition :name="contentTransitionName" mode="out-in">
          <div v-if="activeTab === 'layout'" key="layout" class="space-y-8">
            <HomeFolderSection ref="homeFolderSection" v-model:config="siteSetting" />
            <InteractionSection v-model:config="siteSetting" />
          </div>

          <PreviewerSection
            v-else-if="activeTab === 'preview'"
            key="preview"
            :previewer="previewer"
            :save-loading="saveLoading"
            :save="saveData"
          />

          <div v-else-if="activeTab === 'service'" key="service" class="space-y-8">
            <OnlyOfficeSection
              v-model:config="siteSetting"
              :site-address="officeSite.address"
              :site-hostname="officeSite.hostname"
              :site-loopback="officeSite.loopback"
              :automatic-address="!forcedAddress && !siteSetting.onlyOfficeCallbackBaseUrl?.trim()"
            />
            <KkFileViewSection
              v-model:config="siteSetting"
              :site-address="site.address"
              :site-hostname="site.hostname"
              :site-loopback="site.loopback"
            />
          </div>

          <AnnouncementSection
            v-else-if="activeTab === 'announcement'"
            key="announcement"
            v-model:config="siteSetting"
          />

          <CustomCodeSection
            v-else-if="activeTab === 'custom'"
            key="custom"
            v-model:config="siteSetting"
          />
        </Transition>
      </div>
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import { isMobile } from '~/utils/models/window'
import type { Component } from 'vue'
import SwatchIcon from '~icons/heroicons/swatch'
import EyeIcon from '~icons/heroicons/eye'
import ServerStackIcon from '~icons/heroicons/server-stack'
import MegaphoneIcon from '~icons/heroicons/megaphone'
import CodeBracketIcon from '~icons/heroicons/code-bracket'
import MessageBox from '~/components/messageBox/messageBox'
import AdminConfigLoadError from '~/components/admin/shared/AdminConfigLoadError.vue'
import { changedFields } from '~/composables/admin/useSnapshotDirty'
import ZFilterSegment, { type ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import { loadViewConfigReq, updateViewSettingReq } from '~/api/admin/admin-setting'
import type { ViewConfigVO } from '~/types/admin-setting'
import useStorageConfigStore from '~/stores/storage-config'
import { assessOnlyOfficeAddress, assessOnlyOfficeCallback } from '~/utils/onlyOfficeAddress'
import { isKkFileViewUrlInvalid, KK_FILE_VIEW_URL_ERROR } from './view-setting/service-guide'
import useAdminRouteTab from '~/composables/admin/useAdminRouteTab'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import usePreviewerConfig from '~/composables/admin/usePreviewerConfig'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import useSaveValidation, { focusFirstSettingError } from '~/composables/admin/useSaveValidation'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import useGlobalConfigStore from '~/stores/global-config'
import HomeFolderSection from './view-setting/components/HomeFolderSection.vue'
import InteractionSection from './view-setting/components/InteractionSection.vue'
import PreviewerSection from './view-setting/components/PreviewerSection.vue'
import OnlyOfficeSection from './view-setting/components/OnlyOfficeSection.vue'
import KkFileViewSection from './view-setting/components/KkFileViewSection.vue'
import AnnouncementSection from './view-setting/components/AnnouncementSection.vue'
import CustomCodeSection from './view-setting/components/CustomCodeSection.vue'
import {
  provideViewFieldChanges,
  VIEW_ROW_FIELDS,
  VIEW_SECTION_ROWS,
  type ViewRowName,
} from './view-setting/view-fields'
import { SERVICE_PROBE, createServiceProbe } from './view-setting/service-probe'

type ViewField = keyof ViewConfigVO
type ViewTabName = 'layout' | 'preview' | 'service' | 'announcement' | 'custom'

const PAGE_TITLE = '显示设置'

const globalConfigStore = useGlobalConfigStore()

const tabs = [
  { name: 'layout', label: '外观与交互' },
  { name: 'preview', label: '文件预览', keywords: ['预览类型', '文件后缀', '预览器'] },
  { name: 'service', label: '预览服务', keywords: ['OnlyOffice', 'kkFileView', '在线预览'] },
  { name: 'announcement', label: '全站公告' },
  { name: 'custom', label: '自定义代码', keywords: ['CSS', 'JavaScript', 'JS'] },
]
const { activeTab } = useAdminRouteTab(tabs, {
  aliases: { onlyoffice: 'service', kkfileview: 'service' },
})

const TAB_ICONS: Record<ViewTabName, Component> = {
  layout: SwatchIcon,
  preview: EyeIcon,
  service: ServerStackIcon,
  announcement: MegaphoneIcon,
  custom: CodeBracketIcon,
}

const FIELD_TABS: Partial<Record<ViewField, ViewTabName>> = {
  maxShowSize: 'layout',
  loadMoreSize: 'layout',
  onlyOfficeUrl: 'service',
  onlyOfficeCallbackBaseUrl: 'service',
  kkFileViewUrl: 'service',
}

const {
  configData: siteSetting,
  configLoading: siteSettingLoading,
  configError,
  refreshFailed,
  retryLoad,
  saveData: saveViewConfig,
  saveLoading,
  dirty,
  getSaved,
  resetToSaved,
} = useAdminConfigPage(loadViewConfigReq, updateViewSettingReq, undefined, {
  cacheKey: 'admin-config-view',
  partialForm: true,
  afterLoad: (data) => {
    data.enableNormalDownloadConfirm ??= true
    data.enableBatchDownloadConfirm ??= true
    data.enablePackageDownloadConfirm ??= true
    if (data.favoriteEnabled === null) data.favoriteEnabled = true
    data.fileTreeEnabled ??= true
    data.rootViewMode ??= 'all'
    data.folderFirst ??= true
    data.autoLoadMore ??= false
    data.announcement ??= ''
    return data
  },
})

provide('viewSettingData', siteSetting)
provide(SERVICE_PROBE, createServiceProbe())

const previewer = usePreviewerConfig(siteSetting)

watch(siteSetting, (value) => {
  if (value) previewer.initPreviewerOrder()
})

const collectErrors = () => {
  const errors: Partial<Record<ViewField, string>> = {}
  const saved = getSaved()
  if (!siteSetting.value || !saved) return errors
  const config = changedFields(siteSetting.value, saved)
  const atLeastOne = (value: number | null | undefined) =>
    value != null && Number.isInteger(value) && value >= 1 && value <= 2147483647
  if ('maxShowSize' in config && !atLeastOne(config.maxShowSize))
    errors.maxShowSize = '首次显示至少为 1 条。'
  if ('loadMoreSize' in config && !atLeastOne(config.loadMoreSize))
    errors.loadMoreSize = '每次追加至少为 1 条。'
  const address = assessOnlyOfficeAddress(config.onlyOfficeUrl || '')
  if (address.level === 'error') errors.onlyOfficeUrl = address.message
  const callback = assessOnlyOfficeCallback(config.onlyOfficeCallbackBaseUrl)
  if (callback.error) errors.onlyOfficeCallbackBaseUrl = callback.error
  if ('kkFileViewUrl' in config && isKkFileViewUrlInvalid(config.kkFileViewUrl ?? ''))
    errors.kkFileViewUrl = KK_FILE_VIEW_URL_ERROR
  return errors
}

const validation = useSaveValidation<ViewField>(collectErrors)

const fieldChanges = useSettingFieldChanges(siteSetting, getSaved, VIEW_ROW_FIELDS)

const { sectionChanged } = provideViewFieldChanges({
  rowState: fieldChanges.rowBinding,
  sections: VIEW_SECTION_ROWS,
  rowError: (name: ViewRowName) =>
    (VIEW_ROW_FIELDS[name] as readonly ViewField[])
      .map((field) => validation.errorOf(field))
      .filter(Boolean)
      .join(' '),
  errorOf: validation.errorOf,
})

const tabHasError = (tab: ViewTabName) =>
  (Object.keys(validation.errors.value) as ViewField[]).some((field) => FIELD_TABS[field] === tab)

const TAB_SECTIONS: Record<ViewTabName, readonly string[]> = {
  layout: ['view-setting-home', 'view-setting-interaction'],
  preview: ['view-setting-previewer'],
  service: ['view-setting-onlyoffice', 'view-setting-kkfileview'],
  announcement: ['view-setting-announcement'],
  custom: ['view-setting-custom-code'],
}

const tabChanged = (tab: ViewTabName) =>
  TAB_SECTIONS[tab].some((sectionId) => sectionChanged(sectionId) > 0)

const tabDot = (tab: ViewTabName) => {
  if (tabHasError(tab)) return { dot: 'bg-danger', dotLabel: '有需要修正的项' }
  if (tabChanged(tab)) return { dot: 'bg-zp', dotLabel: '有未保存的修改' }
  return {}
}

const tabOptions = computed<ZFilterSegmentOption[]>(() =>
  tabs.map((tab) => ({
    label: tab.label,
    value: tab.name,
    searchTarget: tab.name,
    icon: TAB_ICONS[tab.name as ViewTabName],
    ...tabDot(tab.name as ViewTabName),
  }))
)

const slideDirection = ref<'left' | 'right'>('left')
const contentTransitionName = computed(() =>
  slideDirection.value === 'left' ? 'zf-tab-slide-left' : 'zf-tab-slide-right'
)

const tabIndex = (name: string) => tabs.findIndex((tab) => tab.name === name)

const switchTab = (value: string | number) => {
  const tab = String(value)
  if (activeTab.value === tab) return
  slideDirection.value = tabIndex(tab) > tabIndex(activeTab.value) ? 'left' : 'right'
  activeTab.value = tab
}

provide('viewSettingActiveTab', computed({ get: () => activeTab.value, set: switchTab }))

const storageConfigStore = useStorageConfigStore()
const forcedAddress = computed(() => storageConfigStore.globalConfig.forceBackendAddress?.trim())

function describeSite(address: string) {
  let hostname = window.location.hostname
  try {
    hostname = new URL(address).hostname.toLowerCase()
  } catch {
    // 后端使用相对地址时沿用当前主机。
  }
  const loopback =
    hostname === 'localhost' ||
    hostname === '::1' ||
    hostname === '[::1]' ||
    hostname.startsWith('127.')
  return { address, hostname, loopback }
}

const site = computed(() => describeSite(globalConfigStore.serverAddress || window.location.origin))
const officeSite = computed(() => {
  const callback = assessOnlyOfficeCallback(siteSetting.value?.onlyOfficeCallbackBaseUrl)
  const base = callback.error ? '' : callback.normalized
  return describeSite(base || forcedAddress.value || site.value.address)
})

const homeFolderSection = useTemplateRef('homeFolderSection')

const switchToErrorTab = () => {
  const errorFields = Object.keys(collectErrors()) as ViewField[]
  const tabsWithErrors = errorFields.map((field) => FIELD_TABS[field])
  const target =
    tabsWithErrors.find((tab) => tab === activeTab.value) ?? tabsWithErrors.find(Boolean)
  if (
    target === 'layout' &&
    (errorFields.includes('maxShowSize') || errorFields.includes('loadMoreSize'))
  ) {
    homeFolderSection.value?.showBrowseScene()
  }
  if (target) switchTab(target)
}

const validateBeforeSave = () => {
  switchToErrorTab()
  return validation.validate()
}

const locateError = () => {
  switchToErrorTab()
  focusFirstSettingError()
}

const saveData = async () => {
  if (!siteSetting.value || !validateBeforeSave()) return false
  const saved = getSaved()
  if (!saved) return false
  const update = changedFields(siteSetting.value, saved)
  if ('onlyOfficeUrl' in update)
    update.onlyOfficeUrl = assessOnlyOfficeAddress(update.onlyOfficeUrl || '').normalized
  if ('onlyOfficeCallbackBaseUrl' in update)
    update.onlyOfficeCallbackBaseUrl = assessOnlyOfficeCallback(
      update.onlyOfficeCallbackBaseUrl
    ).normalized
  if ('kkFileViewUrl' in update) update.kkFileViewUrl = (update.kkFileViewUrl || '').trim()
  return saveViewConfig(update)
}

const handleSave = async () => {
  if (saveLoading.value || !validateBeforeSave()) return
  const conflicts = previewer.conflictSummary.value.length
  if (previewer.isPreviewerDirty.value && conflicts > 0) {
    try {
      await MessageBox.confirm(
        `${conflicts} 个后缀配置了多个预览器，保存后由排在前面的预览器默认打开（前台可在「打开方式」菜单中切换），是否继续保存？`,
        '多预览器后缀提示',
        { confirmButtonText: '继续保存', cancelButtonText: '返回检查', type: 'info' }
      )
    } catch {
      return
    }
  }
  await saveData()
}

const handleReset = () => {
  resetToSaved()
  validation.reset()
}

useUnsavedChangesGuard(dirty, { saving: saveLoading, save: handleSave })
</script>

<style scoped>
.zf-tab-slide-left-enter-active,
.zf-tab-slide-left-leave-active,
.zf-tab-slide-right-enter-active,
.zf-tab-slide-right-leave-active {
  transition:
    opacity 0.2s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.zf-tab-slide-left-enter-from {
  opacity: 0;
  transform: translateX(16px);
}

.zf-tab-slide-left-leave-to {
  opacity: 0;
  transform: translateX(-16px);
}

.zf-tab-slide-right-enter-from {
  opacity: 0;
  transform: translateX(-16px);
}

.zf-tab-slide-right-leave-to {
  opacity: 0;
  transform: translateX(16px);
}

@media (prefers-reduced-motion: reduce) {
  .zf-tab-slide-left-enter-active,
  .zf-tab-slide-left-leave-active,
  .zf-tab-slide-right-enter-active,
  .zf-tab-slide-right-leave-active {
    transition: none;
  }
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 显示设置
</route>
