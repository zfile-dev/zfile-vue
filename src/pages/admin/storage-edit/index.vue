<template>
  <div class="flex h-full flex-col">
    <el-form
      :key="String(route.params.storageId || '')"
      ref="storageEditForm"
      :model="storageItem"
      :label-width="globalConfigStore.adminForm.labelWidth"
      :label-position="globalConfigStore.adminForm.labelPosition"
      :size="globalConfigStore.adminForm.size"
      scroll-to-error
      status-icon
      class="zf-storage-edit zf-admin-form flex min-h-0 flex-1 flex-col"
      :rules="rules"
      :validate-on-rule-change="false"
    >
      <AdminSettingLayout>
        <AdminPageHeader title="存储源信息" back-to="/admin/storage-list">
          <template #action>
            <a
              class="link inline-flex items-center gap-1 text-sm"
              target="_blank"
              href="https://docs.zfile.vip/category/%E5%AD%98%E5%82%A8%E6%BA%90%E7%A4%BA%E4%BE%8B%E9%85%8D%E7%BD%AE"
              >查看配置文档<i-heroicons-arrow-up-right class="h-4 w-4" aria-hidden="true"
            /></a>
          </template>
        </AdminPageHeader>

        <ZInfoCard
          v-if="createBlockedByQuota && createQuotaNotice"
          type="warning"
          :title="createQuotaNotice.title"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span>{{ createQuotaNotice.description }}</span>
            <el-button
              v-if="isProEdition"
              type="primary"
              link
              size="small"
              @click="router.push('/admin/license')"
            >
              前往授权管理
            </el-button>
          </div>
        </ZInfoCard>

        <ol
          v-if="pageLoading"
          class="zf-storage-edit__wizard-steps animate-pulse"
          aria-hidden="true"
        >
          <li v-for="i in 3" :key="i" class="zf-storage-edit__wizard-step">
            <span class="wizard-step__connector wizard-step__connector--left" />
            <span class="wizard-step__connector wizard-step__connector--right" />
            <span class="wizard-step__badge" />
            <span class="wizard-step__title">
              <span class="inline-block h-3 w-14 rounded-zf-sm bg-border align-middle" />
            </span>
          </li>
        </ol>
        <ol v-else ref="stepsRef" class="zf-storage-edit__wizard-steps">
          <li
            v-for="(step, idx) in renderSteps"
            :key="step.key"
            class="zf-storage-edit__wizard-step"
            :class="{
              'is-active': idx === currentStepIndex,
              'is-done': isStepDone(idx),
              'is-clickable': canClickStep(idx),
              'next-is-done': idx + 1 < renderSteps.length && isStepDone(idx + 1),
            }"
            :role="canClickStep(idx) ? 'button' : undefined"
            :tabindex="canClickStep(idx) ? 0 : undefined"
            :aria-current="idx === currentStepIndex ? 'step' : undefined"
            @click="onStepClick(idx)"
            @keydown.enter.prevent="onStepClick(idx)"
            @keydown.space.prevent="onStepClick(idx)"
          >
            <span class="wizard-step__connector wizard-step__connector--left" />
            <span class="wizard-step__connector wizard-step__connector--right" />

            <span class="wizard-step__badge">
              <CheckIcon v-if="isStepDone(idx)" class="wizard-step__glyph" />
              <component :is="step.icon" v-else class="wizard-step__glyph" />
            </span>

            <span class="wizard-step__title">{{ step.title }}</span>
          </li>
        </ol>

        <AdminSettingSkeleton
          v-if="pageLoading"
          embedded
          :groups="[
            { header: false, rows: ['input', 'input', 'block', 'input'] },
            { header: false, rows: ['switch', 'input', 'input'] },
          ]"
        />
        <div v-else class="storage-edit-step-panel">
          <StorageEditStep
            v-model:storage-item="storageItem"
            :step="currentStep"
            :support-storage-type="supportStorageType"
            :is-edit-mode="isEditMode"
            :field-show-map="fieldShowMap"
            :bucket-list="bucketList"
            :drives-list="drivesList"
            :sharepoint-sites="sharepointSites"
            :sharepoint-site-lists="sharepointSiteLists"
            :cors-tips="corsTips"
            :bucket-region-tip="bucketRegionTip"
            :show-schema-tips="showSchemaTips"
            :server-address="serverAddress"
            :webdav-copy-probe-loading="webdavCopyProbeLoading"
            :webdav-copy-probe-disabled="pageLoading || connectionTestLoading"
            @open115-login="onOpen115LoginSuccess"
            @baidu-netdisk-login="onBaiduNetdiskLoginSuccess"
            @probe-webdav-copy-capability="probeWebdavCopyCapability"
          />
        </div>
      </AdminSettingLayout>
    </el-form>

    <el-tour
      v-model="fieldTourVisible"
      :close-on-press-escape="false"
      :scroll-into-view-options="{ behavior: 'instant', block: 'center' }"
      :content-style="{ width: 'min(320px, calc(100vw - 32px))' }"
    >
      <el-tour-step
        :target="fieldTourTarget"
        :title="fieldTour?.title"
        :description="fieldTour?.description"
        :next-button-props="{ children: '知道了' }"
      />
      <template #indicators><span /></template>
    </el-tour>

    <Teleport defer to="main">
      <StorageEditFooter
        :loading="pageLoading"
        :is-first-step="isFirstStep"
        :is-last-step="isLastStep"
        :is-edit-mode="isEditMode"
        :show-connection-test="showFooterConnectionTest"
        :connection-test-loading="connectionTestLoading"
        :connection-test-state="connectionTestState"
        :connection-test-result="connectionTestResult"
        :webdav-copy-probe-loading="webdavCopyProbeLoading"
        :save-disabled="createBlockedByQuota"
        @prev="goPrev"
        @next="goNext"
        @submit="handleSubmit"
        @test-connection="testConnection"
        @clear-connection-test="resetConnectionTest"
      />
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import type { FormInstance } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'
import CheckIcon from '~icons/heroicons/check-20-solid'
import { loadSiteConfigReq } from '~/api/admin/admin-setting'
import { loadStorageListReq } from '~/api/admin/admin-storage'
import ZInfoCard from '~/components/ZInfoCard.vue'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import useEdition from '~/composables/useEdition'
import {
  buildQuotaLimitTooltip,
  buildResourceQuotaNotice,
  isQuotaReached,
} from '~/utils/resource-quota'
import useGlobalConfigStore from '~/stores/global-config'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import StorageEditFooter from './components/StorageEditFooter.vue'
import StorageEditStep from './components/StorageEditStep.vue'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import { useStorageEditData } from './composables/useStorageEditData'
import { useStorageEditRules } from './composables/useStorageEditRules'
import { useStorageEditSubmit } from './composables/useStorageEditSubmit'
import { useStorageEditWizard } from './composables/useStorageEditWizard'
import { useStorageProviderTools } from './composables/useStorageProviderTools'
import { useStorageSourceParams } from './composables/useStorageSourceParams'
import { useWebdavCopyCapabilityProbe } from './composables/useWebdavCopyCapabilityProbe'
import {
  useStorageTestConnection,
  isConnectionProbeUnsupported,
} from './composables/useStorageTestConnection'

const { configData: siteSetting } = useAdminConfigPage(loadSiteConfigReq, undefined, undefined, {
  cacheKey: 'admin-config-site',
})
const globalConfigStore = useGlobalConfigStore()
const toast = useToast()
const router = useRouter()
const route = useRoute()
const storageEditForm = ref<FormInstance>()
const { isProEdition, licenseMaxStorages } = useEdition()

const { storageItem, supportStorageType, loading, initialized, isEditMode, currentEditStorageKey } =
  useStorageEditData(route)
const existingStorageCount = ref<number | null>(null)
const createBlockedByQuota = computed(
  () => !isEditMode.value && isQuotaReached(existingStorageCount.value, licenseMaxStorages.value)
)
const createQuotaNotice = computed(() => {
  if (existingStorageCount.value == null || licenseMaxStorages.value == null) return null
  return buildResourceQuotaNotice('存储源', existingStorageCount.value, licenseMaxStorages.value)
})
const createQuotaTooltip = computed(() =>
  licenseMaxStorages.value != null
    ? buildQuotaLimitTooltip('存储源', licenseMaxStorages.value, '新增')
    : ''
)
watch(
  [isEditMode, licenseMaxStorages],
  async ([editing, maxStorages]) => {
    if (editing || maxStorages == null) {
      existingStorageCount.value = null
      return
    }
    try {
      const res = await loadStorageListReq({} as Record<string, never>)
      existingStorageCount.value = Array.isArray(res.data) ? res.data.length : 0
    } catch {
      existingStorageCount.value = null
    }
  },
  { immediate: true }
)
const { storageSourceParamList, fieldShowMap, paramsLoading } = useStorageSourceParams(
  storageItem,
  isEditMode
)
const baselineReady = ref(false)
const { dirty, markSaved } = useSnapshotDirty(() => storageItem.value, {
  paused: () => !baselineReady.value,
})
const pageLoading = computed(() => loading.value || (initialized.value && !baselineReady.value))
watch(
  () => route.params.storageId,
  () => {
    baselineReady.value = false
  },
  { flush: 'sync' }
)
watch(
  [initialized, paramsLoading],
  async () => {
    await nextTick()
    if (!initialized.value || paramsLoading.value || baselineReady.value) return
    markSaved()
    baselineReady.value = true
  },
  { immediate: true }
)
useUnsavedChangesGuard(dirty, { loading, saving: loading })
const stepsRef = ref<HTMLElement | null>(null)
const { rules } = useStorageEditRules(currentEditStorageKey, storageSourceParamList)
const {
  bucketList,
  corsTips,
  bucketRegionTip,
  drivesList,
  sharepointSites,
  sharepointSiteLists,
  showSchemaTips,
  onOpen115LoginSuccess,
  onBaiduNetdiskLoginSuccess,
} = useStorageProviderTools(storageItem)

const {
  renderSteps,
  currentStep,
  currentStepIndex,
  isFirstStep,
  isLastStep,
  visitedStepKeys,
  goNext,
  goPrev,
  goToStep,
  handleValidationFailure,
  findStepIndexByProp,
} = useStorageEditWizard({
  storageEditForm,
  storageSourceParamList,
  fieldShowMap,
  storageItem,
  isEditMode,
})

interface FieldTour {
  prop: string
  title: string
  description: string
}

const FIELD_TOURS: Record<string, FieldTour> = {
  proxyId: {
    prop: 'storageSourceAllParam.proxyId',
    title: '网络代理',
    description: '在这里更换该存储源使用的网络代理。',
  },
  searchEnable: {
    prop: 'searchEnable',
    title: '文件搜索',
    description: '开启后保存，用户在该存储源上的搜索权限才会生效。',
  },
}

const routeField = computed(() => {
  const field = route.query.field
  return typeof field === 'string' ? field : null
})
const fieldTour = computed(() => (routeField.value ? FIELD_TOURS[routeField.value] : undefined))

const routeFieldStepKey = computed(() => {
  if (!isEditMode.value || !baselineReady.value || !routeField.value) return null
  const index = findStepIndexByProp(routeField.value)
  return index < 0 ? null : `${routeField.value}:${index}`
})

const FIELD_TOUR_WAIT_MS = 3000

const waitForFieldElement = async (prop: string, isCancelled: () => boolean) => {
  const deadline = Date.now() + FIELD_TOUR_WAIT_MS
  while (!isCancelled() && Date.now() < deadline) {
    const element = storageEditForm.value?.getField(prop)?.$el
    if (element instanceof HTMLElement) return element
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
  return undefined
}

const fieldTourVisible = ref(false)
const fieldTourTarget = shallowRef<HTMLElement>()
const closeFieldTour = () => {
  fieldTourVisible.value = false
}

useModalLayerRegistration(fieldTourVisible, {
  source: 'storage-field-tour',
  onEscape: closeFieldTour,
})
useDialogBackClose({ visible: () => fieldTourVisible.value, close: closeFieldTour })

watch(currentStepIndex, closeFieldTour)
watch(
  currentStepIndex,
  () => {
    stepsRef.value?.scrollIntoView({ block: 'start', behavior: 'instant' })
  },
  { flush: 'post' }
)
watch(
  () => route.params.storageId,
  () => {
    closeFieldTour()
    currentStepIndex.value = 0
    visitedStepKeys.value.clear()
  }
)

watch(routeFieldStepKey, async (key, _previousKey, onCleanup) => {
  closeFieldTour()
  if (!key || !routeField.value) return
  const index = findStepIndexByProp(routeField.value)
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  currentStepIndex.value = index
  visitedStepKeys.value.add(renderSteps.value[index].key)
  const tour = fieldTour.value
  if (!tour) return
  const target = await waitForFieldElement(tour.prop, () => cancelled)
  if (!cancelled && target) {
    fieldTourTarget.value = target
    fieldTourVisible.value = true
  }
})

const serverAddress = computed(() => {
  return siteSetting.value?.forceBackendAddress || globalConfigStore.serverAddress
})

const { submitForm } = useStorageEditSubmit({
  storageEditForm,
  storageItem,
  loading,
  isEditMode,
  router,
  handleValidationFailure,
  onSaved: () => markSaved(),
})
const handleSubmit = () => {
  if (createBlockedByQuota.value) {
    toast.warning(createQuotaTooltip.value)
    return
  }
  submitForm()
}

const {
  testConnection,
  testLoading: connectionTestLoading,
  testState: connectionTestState,
  testResult: connectionTestResult,
  resetTest: resetConnectionTest,
} = useStorageTestConnection(storageItem)

const { probeCopyCapability: probeWebdavCopyCapability, probeLoading: webdavCopyProbeLoading } =
  useWebdavCopyCapabilityProbe(storageItem)

const supportConnectionTest = computed(
  () => !!storageItem.value.type && !isConnectionProbeUnsupported(storageItem.value.type)
)

// 本地存储可能跳过连接步骤，测试入口需回退到路径步骤。
const connectionTestStepKey = computed(() =>
  renderSteps.value.some((step) => step.key === 'connection') ? 'connection' : 'path'
)
const connectionTestStepIndex = computed(() =>
  renderSteps.value.findIndex((step) => step.key === connectionTestStepKey.value)
)

const showFooterConnectionTest = computed(
  () =>
    supportConnectionTest.value &&
    (isEditMode.value ||
      (connectionTestStepIndex.value >= 0 &&
        currentStepIndex.value >= connectionTestStepIndex.value))
)

const canClickStep = (index: number) => {
  if (index <= currentStepIndex.value) return true
  if (isEditMode.value) return true
  const targetKey = renderSteps.value[index]?.key
  return targetKey ? visitedStepKeys.value.has(targetKey) : false
}

const isStepDone = (index: number) => {
  if (index === currentStepIndex.value) return false
  if (isEditMode.value) return true
  return index < currentStepIndex.value
}

const onStepClick = (index: number) => {
  if (!canClickStep(index)) return
  void goToStep(index)
}
</script>

<style scoped>
.zf-storage-edit :deep(.el-form-item-input > .el-select) {
  width: 100%;
}

.zf-storage-edit__wizard-steps {
  --zf-step-active-bg: var(--el-color-primary);
  --zf-step-active-border: var(--el-color-primary);
  --zf-step-active-color: var(--el-color-white);
  --zf-step-active-ring: var(--el-color-primary-light-8);
  --zf-step-done-bg: var(--el-color-success);
  --zf-step-done-border: var(--el-color-success);
  --zf-step-done-color: var(--el-color-white);
  --zf-step-done-line: var(--el-color-success);
  display: flex;
  align-items: flex-start;
  list-style: none;
  margin: 4px 0 24px;
  padding: 0;
}

:global(html.dark .zf-storage-edit__wizard-steps) {
  --zf-step-active-bg: rgb(var(--zfile-primary-rgb) / 0.16);
  --zf-step-active-border: rgb(var(--zf-text-zp-rgb) / 0.5);
  --zf-step-active-color: rgb(var(--zf-text-zp-rgb));
  --zf-step-active-ring: rgb(var(--zfile-primary-rgb) / 0.14);
  --zf-step-done-bg: rgb(var(--zf-text-success-rgb) / 0.12);
  --zf-step-done-border: rgb(var(--zf-text-success-rgb) / 0.38);
  --zf-step-done-color: rgb(var(--zf-text-success-rgb));
  --zf-step-done-line: rgb(var(--zf-text-success-rgb) / 0.34);
}

.zf-storage-edit__wizard-step {
  flex: 1;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 8px 4px 4px;
  user-select: none;
}

.zf-storage-edit__wizard-step.is-clickable {
  cursor: pointer;
}

.wizard-step__badge {
  position: relative;
  z-index: 1;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--el-fill-color);
  color: var(--el-text-color-placeholder);
  border: 2px solid var(--el-border-color);
  transition:
    background-color 0.25s ease,
    border-color 0.25s ease,
    color 0.25s ease,
    box-shadow 0.25s ease,
    transform 0.2s ease;
}

.wizard-step__glyph {
  width: 16px;
  height: 16px;
}

.wizard-step__title {
  font-size: 13px;
  font-weight: 500;
  color: var(--el-text-color-secondary);
  letter-spacing: 0.25px;
  transition: color 0.25s ease;
  text-align: center;
  line-height: 1.4;
}

.wizard-step__connector {
  position: absolute;
  top: 25px;
  height: 2px;
  background: var(--el-border-color);
  z-index: 0;
  transition: background-color 0.3s ease;
}

.wizard-step__connector--left {
  left: 0;
  right: 50%;
  margin-right: 22px;
}

.wizard-step__connector--right {
  left: 50%;
  right: 0;
  margin-left: 22px;
}

.zf-storage-edit__wizard-step:first-child .wizard-step__connector--left,
.zf-storage-edit__wizard-step:last-child .wizard-step__connector--right {
  display: none;
}

.zf-storage-edit__wizard-step.is-active .wizard-step__badge {
  background: var(--zf-step-active-bg);
  border-color: var(--zf-step-active-border);
  color: var(--zf-step-active-color);
  box-shadow: 0 0 0 4px var(--zf-step-active-ring);
}

.zf-storage-edit__wizard-step.is-active .wizard-step__title {
  color: rgb(var(--zf-text-zp-rgb));
  font-weight: 600;
}

.zf-storage-edit__wizard-step.is-done .wizard-step__badge {
  background: var(--zf-step-done-bg);
  border-color: var(--zf-step-done-border);
  color: var(--zf-step-done-color);
}

.zf-storage-edit__wizard-step.is-done .wizard-step__title {
  color: rgb(var(--zf-text-success-rgb));
}

.zf-storage-edit__wizard-step.is-done .wizard-step__connector--left,
.zf-storage-edit__wizard-step.is-done .wizard-step__connector--right,
.zf-storage-edit__wizard-step.is-active .wizard-step__connector--left,
.zf-storage-edit__wizard-step.next-is-done .wizard-step__connector--right {
  background: var(--zf-step-done-line);
}

.zf-storage-edit__wizard-step.is-clickable:hover .wizard-step__badge {
  transform: translateY(-1px);
  box-shadow: var(--el-box-shadow-light);
}

.storage-edit-step-panel {
  min-height: 320px;
  padding: 16px 4px;
}

:deep(.el-form-item) {
  transition: outline 0.2s ease-in-out;
}

:deep(.zf-storage-edit--error-flash) {
  outline: 2px solid var(--el-color-danger);
  outline-offset: 4px;
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 新增存储源
</route>
