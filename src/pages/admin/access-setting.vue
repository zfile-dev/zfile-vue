<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="loadingConfig"
      :groups="[{ rows: ['panel'] }, { rows: ['panel', 'input'] }, { rows: ['block', 'block'] }]"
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
      :save-disabled="saveBlocked"
      :save-dirty="dirty"
      :save-error-count="validation.errorCount.value"
      save-button-text="保存访问控制设置"
      @reset="resetToSaved"
      @save="handleSave"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <AdminSettingAnchorNav :items="anchorNavItems" />

      <div class="space-y-8">
        <GuestAccessSection v-model:config="guestConfig" class="scroll-mt-16" />

        <ProxyInspectionSection
          v-model:config="accessConfig"
          :presets="clientIpPresets"
          :inspection="clientIpInspection"
          :loading="clientIpInspectionLoading"
          :error-msg="clientIpInspectionError"
          class="scroll-mt-16"
          @refresh="inspectClientIp"
        />

        <AdminSettingGroup
          id="access-setting-blocklist"
          variant="card"
          :hue="ACCESS_SECTION_HUES['access-setting-blocklist']"
          :icon="NoSymbolIcon"
          title="访问黑名单"
          :changed-count="sectionChanged('access-setting-blocklist')"
          class="scroll-mt-16"
          grid
        >
          <IpBlocklistSection
            ref="ipSectionRef"
            v-model:config="accessConfig"
            :client-ip="clientIpInspection?.clientIp"
            :client-ip-loading="clientIpInspectionLoading"
            :client-ip-error="clientIpInspectionError"
          />

          <UserAgentBlocklistSection
            ref="uaSectionRef"
            v-model:config="accessConfig"
            :user-agent="userAgent"
          />
        </AdminSettingGroup>
      </div>
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import EyeIcon from '~icons/heroicons/eye'
import GlobeAltIcon from '~icons/heroicons/globe-alt'
import NoSymbolIcon from '~icons/heroicons/no-symbol'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminSettingAnchorNav from '~/components/admin/shared/AdminSettingAnchorNav.vue'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import GuestAccessSection, {
  type GuestConfigModel,
} from './access-setting/components/GuestAccessSection.vue'
import ProxyInspectionSection, {
  type ProxyConfigModel,
} from './access-setting/components/ProxyInspectionSection.vue'
import IpBlocklistSection from './access-setting/components/IpBlocklistSection.vue'
import UserAgentBlocklistSection from './access-setting/components/UserAgentBlocklistSection.vue'

import {
  loadAccessConfigReq,
  loadGuestConfigReq,
  updateAccessPageReq,
  inspectClientIpReq,
  type ClientIpInspection,
} from '~/api/admin/admin-setting'
import type { ClientIpPresetsVO } from '~/types/admin-setting'
import useClientInfo from '~/composables/admin/useClientInfo'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import useSaveValidation from '~/composables/admin/useSaveValidation'
import {
  provideAccessFieldChanges,
  ACCESS_ROW_FIELDS,
  ACCESS_SECTION_HUES,
  ACCESS_SECTION_ROWS,
  GUEST_ROW_FIELDS,
  type AccessRowName,
} from './access-setting/access-fields'

const PAGE_TITLE = '访问控制'

const toast = useToast()
const { userAgent } = useClientInfo()

const loadingConfig = ref(false)
const saving = ref(false)

const anchorItems = [
  { id: 'access-setting-guest', label: '访客访问', icon: EyeIcon },
  { id: 'access-setting-client-ip', label: '客户端 IP', icon: GlobeAltIcon },
  { id: 'access-setting-blocklist', label: '黑名单', icon: NoSymbolIcon },
]

const guestConfig = reactive<GuestConfigModel>({
  guestHomepageMode: 'default',
  guestHomepageScope: 'fileHome',
  guestHomepageTitle: '',
  guestHomepageMessage: '',
  guestHomepageShowLoginButton: true,
  guestIndexHtml: '',
})

const accessConfig = reactive<
  ProxyConfigModel & { accessIpBlocklist: string; accessUaBlocklist: string }
>({
  customClientIpHeaders: '',
  trustedProxyCidrs: '',
  accessIpBlocklist: '',
  accessUaBlocklist: '',
})

const clientIpPresets = reactive<ClientIpPresetsVO>({
  recommendedClientIpHeaders: '',
  recommendedTrustedProxyCidrs: '',
  cloudflareTrustedProxyCidrs: '',
})

const { dirty, markSaved, getSaved } = useSnapshotDirty(
  () => ({
    guest: guestConfig,
    access: accessConfig,
  }),
  { paused: loadingConfig }
)

const guestChanges = useSettingFieldChanges(
  guestConfig,
  () => getSaved()?.guest ?? null,
  GUEST_ROW_FIELDS
)
const accessChanges = useSettingFieldChanges(
  accessConfig,
  () => getSaved()?.access ?? null,
  ACCESS_ROW_FIELDS
)

const isGuestRow = (name: AccessRowName): name is keyof typeof GUEST_ROW_FIELDS =>
  name in GUEST_ROW_FIELDS

const GUEST_ROW_MODES: Partial<Record<AccessRowName, readonly string[]>> = {
  guestScope: ['redirectLogin', 'customText', 'customHtml'],
  guestTitle: ['customText'],
  guestMessage: ['customText'],
  guestLoginButton: ['customText'],
  guestHtml: ['customHtml'],
}

const { sectionChanged } = provideAccessFieldChanges({
  rowState: (name) =>
    isGuestRow(name) ? guestChanges.rowBinding(name) : accessChanges.rowBinding(name),
  sections: ACCESS_SECTION_ROWS,
  rowError: (name) => validation.errorOf(name),
  errorOf: (name) => validation.errorOf(name),
  rowVisible: (name) => GUEST_ROW_MODES[name]?.includes(guestConfig.guestHomepageMode) ?? true,
})

const anchorNavItems = computed(() =>
  anchorItems.map((item) => ({
    ...item,
    hue: ACCESS_SECTION_HUES[item.id],
    changed: sectionChanged(item.id) > 0,
  }))
)

const clientIpInspection = ref<ClientIpInspection | null>(null)
const clientIpInspectionLoading = ref(false)
const clientIpInspectionError = ref('')
let clientIpInspectionRequestId = 0

const inspectClientIpDebounced = useDebounceFn(async (requestId: number) => {
  if (requestId !== clientIpInspectionRequestId) return
  try {
    const response = await inspectClientIpReq({
      customClientIpHeaders: accessConfig.customClientIpHeaders || '',
      trustedProxyCidrs: accessConfig.trustedProxyCidrs || '',
    })
    if (requestId === clientIpInspectionRequestId) {
      clientIpInspection.value = response.data
      console.log('[AdminAccess] 客户端真实 IP 探针检测成功:', response.data)
    }
  } catch (error) {
    if (requestId === clientIpInspectionRequestId) {
      clientIpInspection.value = null
      clientIpInspectionError.value = '当前请求的客户端 IP 识别失败'
      console.error('[AdminAccess] 客户端真实 IP 探针检测失败:', error)
    }
  } finally {
    if (requestId === clientIpInspectionRequestId) {
      clientIpInspectionLoading.value = false
    }
  }
}, 300)

const inspectClientIp = () => {
  // 防抖只延迟新请求，旧结果必须在配置变化时立即失效。
  const requestId = ++clientIpInspectionRequestId
  clientIpInspection.value = null
  clientIpInspectionLoading.value = true
  clientIpInspectionError.value = ''
  void inspectClientIpDebounced(requestId)
}

watch(
  () => [accessConfig.customClientIpHeaders, accessConfig.trustedProxyCidrs],
  () => {
    inspectClientIp()
  },
  { flush: 'sync' }
)

const loadAllConfig = async () => {
  loadingConfig.value = true
  try {
    const [guestRes, accessRes] = await Promise.all([loadGuestConfigReq(), loadAccessConfigReq()])

    const guestData = guestRes.data || {}
    const accessData = accessRes.data || {}

    guestConfig.guestHomepageMode =
      guestData.guestHomepageMode || (guestData.guestIndexHtml ? 'customHtml' : 'default')
    guestConfig.guestHomepageScope = guestData.guestHomepageScope || 'fileHome'
    guestConfig.guestHomepageTitle = guestData.guestHomepageTitle || ''
    guestConfig.guestHomepageMessage = guestData.guestHomepageMessage || ''
    guestConfig.guestHomepageShowLoginButton = guestData.guestHomepageShowLoginButton ?? true
    guestConfig.guestIndexHtml = guestData.guestIndexHtml || ''

    accessConfig.customClientIpHeaders = accessData.customClientIpHeaders || ''
    accessConfig.trustedProxyCidrs = accessData.trustedProxyCidrs || ''
    accessConfig.accessIpBlocklist = accessData.accessIpBlocklist || ''
    accessConfig.accessUaBlocklist = accessData.accessUaBlocklist || ''
    clientIpPresets.recommendedClientIpHeaders = accessData.recommendedClientIpHeaders || ''
    clientIpPresets.recommendedTrustedProxyCidrs = accessData.recommendedTrustedProxyCidrs || ''
    clientIpPresets.cloudflareTrustedProxyCidrs = accessData.cloudflareTrustedProxyCidrs || ''

    markSaved()
    console.log('[AdminAccess] 访问控制配置加载完成')
    inspectClientIp()
  } catch (err) {
    console.error('[AdminAccess] 加载访问控制配置失败:', err)
  } finally {
    loadingConfig.value = false
  }
}

const resetToSaved = () => {
  const saved = getSaved()
  if (!saved) return
  Object.assign(guestConfig, saved.guest)
  Object.assign(accessConfig, saved.access)
  validation.reset()
  toast.info('已恢复为保存前状态')
  console.log('[AdminAccess] 已回滚配置至快照')
}

const ipSectionRef = ref<InstanceType<typeof IpBlocklistSection>>()
const uaSectionRef = ref<InstanceType<typeof UserAgentBlocklistSection>>()

const ipSaveBlocked = computed(
  () =>
    Boolean(accessConfig.accessIpBlocklist.trim()) &&
    (clientIpInspectionLoading.value ||
      !clientIpInspection.value?.clientIp ||
      !ipSectionRef.value?.selfCheckReady)
)

const uaSaveBlocked = computed(
  () =>
    Boolean(accessConfig.accessUaBlocklist.trim()) &&
    !uaSectionRef.value?.selfCheckReady &&
    !uaSectionRef.value?.selfCheckError
)

const saveBlocked = computed(() => ipSaveBlocked.value || uaSaveBlocked.value)

const validation = useSaveValidation<AccessRowName>(() => {
  const errors: Partial<Record<AccessRowName, string>> = {}
  if (guestConfig.guestHomepageMode === 'customText') {
    if (!guestConfig.guestHomepageTitle.trim()) errors.guestTitle = '请填写提示标题。'
    if (!guestConfig.guestHomepageMessage.trim()) errors.guestMessage = '请填写提示内容。'
  }
  if (ipSectionRef.value?.isSelfBlocked) {
    errors.ipBlocklist = '规则会拦截你当前的 IP，已阻止保存。'
  }
  if (uaSectionRef.value?.isSelfBlocked) {
    errors.uaBlocklist = '规则会拦截你当前的浏览器，已阻止保存。'
  } else if (accessConfig.accessUaBlocklist.trim() && uaSectionRef.value?.selfCheckError) {
    errors.uaBlocklist = '当前浏览器检测失败，请重新检测后再保存。'
  }
  return errors
})

const handleSave = async () => {
  if (saving.value) return
  if (!validation.validate()) return

  saving.value = true
  try {
    await updateAccessPageReq({
      guest: {
        guestHomepageMode: guestConfig.guestHomepageMode,
        guestHomepageScope: guestConfig.guestHomepageScope,
        guestHomepageTitle: guestConfig.guestHomepageTitle,
        guestHomepageMessage: guestConfig.guestHomepageMessage,
        guestHomepageShowLoginButton: guestConfig.guestHomepageShowLoginButton,
        guestIndexHtml: guestConfig.guestIndexHtml,
      },
      access: {
        customClientIpHeaders: accessConfig.customClientIpHeaders,
        trustedProxyCidrs: accessConfig.trustedProxyCidrs,
        accessIpBlocklist: accessConfig.accessIpBlocklist,
        accessUaBlocklist: accessConfig.accessUaBlocklist,
      },
    })

    await loadAllConfig()
    toast.success('访问控制设置已保存')
    console.log('[AdminAccess] 访问控制设置保存成功')
  } catch (err) {
    console.error('[AdminAccess] 保存访问控制配置失败:', err)
  } finally {
    saving.value = false
  }
}

useUnsavedChangesGuard(dirty, {
  saving,
  loading: loadingConfig,
  saveDisabled: saveBlocked,
  save: () => handleSave(),
})

onMounted(() => {
  loadAllConfig()
})

onBeforeUnmount(() => {
  clientIpInspectionRequestId++
})
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 访问控制
</route>
