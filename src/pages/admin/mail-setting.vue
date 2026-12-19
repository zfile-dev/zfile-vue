<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="loadingConfig"
      :groups="
        activeTab === 'template'
          ? [{ icon: false, rows: ['block', 'block', 'block'] }]
          : [{ rows: ['switch', 'switch', 'switch'] }, { fields: 4 }]
      "
      save-bar
    >
      <AdminPageHeader :title="PAGE_TITLE" />
      <ZFilterSegment
        :model-value="activeTab"
        :options="tabOptions"
        :responsive="false"
        aria-label="切换邮件设置分区"
      />
    </AdminSettingSkeleton>

    <AdminConfigLoadError
      v-else-if="!hasSaved || refreshFailed"
      :title="PAGE_TITLE"
      :refresh="refreshFailed"
      @retry="refreshFailed ? reloadService() : loadAllData()"
    />
    <AdminSettingLayout
      v-else
      :show-save-button="hasSaved"
      show-reset-button
      :save-loading="saving"
      :save-disabled="saveDisabled"
      :save-dirty="dirty"
      :save-error-count="validation.errorCount.value"
      :locate-error="locateError"
      save-button-text="保存邮件配置"
      @reset="resetToSaved"
      @save="handleSave"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <div class="flex flex-wrap items-center justify-between gap-3">
        <ZFilterSegment
          :model-value="activeTab"
          :options="tabOptions"
          :responsive="false"
          aria-label="切换邮件设置分区"
          @change="switchTab"
        />

        <Transition name="zf-actions-morph">
          <div v-if="activeTab === 'template'">
            <MailTestSendPopover
              trigger-text="测试当前模板"
              :template-label="templateTypeLabel"
              :default-recipient="mailConfig.fromAddress"
              :send="sendTest"
            />
          </div>
        </Transition>
      </div>

      <div class="relative">
        <Transition :name="contentTransitionName" mode="out-in">
          <div v-if="activeTab === 'service'" key="service" class="zf-mail-service">
            <div class="zf-mail-service__grid">
              <MailAccountUses v-model:config="mailConfig" class="zf-mail-service__uses min-w-0" />
              <SmtpServiceSection
                v-model:config="mailConfig"
                class="min-w-0"
                :show-unconfigured="hasSaved && !mailConfig.configured"
                :testing-connection="testingConnection"
                :connection-result="connectionResult"
                :template-label="templateTypeLabel"
                :send-test="sendTest"
                @test-connection="testConnection"
              />
            </div>
          </div>

          <div
            v-else
            key="template"
            class="space-y-4"
            :aria-busy="loadingTemplate"
            :inert="loadingTemplate"
          >
            <MailTemplateSection
              v-model:template="templateData"
              :selected-type="selectedTemplateType"
              :preview-content="previewHtml"
              @change-type="changeTemplateType"
            />
          </div>
        </Transition>
      </div>
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import ZFilterSegment, { type ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import MessageBox from '~/components/messageBox/messageBox'
import SmtpServiceSection, {
  type MailConnectionResult,
} from './mail-setting/components/SmtpServiceSection.vue'
import MailAccountUses from './mail-setting/components/MailAccountUses.vue'
import MailTemplateSection from './mail-setting/components/MailTemplateSection.vue'
import MailTestSendPopover from './mail-setting/components/MailTestSendPopover.vue'
import {
  provideMailFieldChanges,
  MAIL_SECTION_ROWS,
  MAIL_SERVICE_ROW_FIELDS,
  MAIL_TEMPLATE_ROW_FIELDS,
  type MailRowName,
} from './mail-setting/mail-fields'

import {
  loadMailConfigReq,
  loadMailTemplateReq,
  sendTestMailReq,
  testMailConnectionReq,
  updateMailConfigReq,
  updateMailTemplateReq,
  type MailConfigVO,
  type MailTemplateVO,
  type MailTemplateType,
} from '~/api/admin/admin-mail'
import useStorageConfigStore from '~/stores/storage-config'
import EnvelopeIcon from '~icons/heroicons/envelope'
import CodeBracketIcon from '~icons/heroicons/code-bracket'
import useAdminRouteTab from '~/composables/admin/useAdminRouteTab'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import AdminConfigLoadError from '~/components/admin/shared/AdminConfigLoadError.vue'
import useSnapshotDirty, { changedFields } from '~/composables/admin/useSnapshotDirty'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import useSaveValidation, { focusFirstSettingError } from '~/composables/admin/useSaveValidation'
import { getErrorMessage } from '~/utils/http-error'

const PAGE_TITLE = '邮件服务'

const toast = useToast()
const storageConfigStore = useStorageConfigStore()

const tabs = [
  { name: 'service', label: '发信服务' },
  { name: 'template', label: '邮件模板' },
]
const { activeTab } = useAdminRouteTab(tabs)
const slideDirection = ref<'left' | 'right'>('left')

const switchTab = (value: string | number) => {
  const tab = value === 'template' ? 'template' : 'service'
  if (activeTab.value === tab) return
  slideDirection.value = tab === 'template' ? 'left' : 'right'
  activeTab.value = tab
  console.log(`[AdminMail] 切换至 Tab: ${tab}, 动效方向: ${slideDirection.value}`)
}

const contentTransitionName = computed(() =>
  slideDirection.value === 'left' ? 'zf-tab-slide-left' : 'zf-tab-slide-right'
)
const tabOptions = computed<ZFilterSegmentOption[]>(() => [
  {
    label: '发信服务',
    value: 'service',
    searchTarget: 'service',
    icon: EnvelopeIcon,
    ...tabDot('service'),
  },
  {
    label: '邮件模板',
    value: 'template',
    searchTarget: 'template',
    icon: CodeBracketIcon,
    badge: Object.keys(templateTypeLabels).length,
    ...tabDot('template'),
  },
])
const loadingConfig = ref(true)
const refreshFailed = ref(false)
const saving = ref(false)
const loadingTemplate = ref(false)
const testingConnection = ref(false)
const connectionResult = ref<MailConnectionResult | null>(null)

const mailConfig = reactive<MailConfigVO>({
  host: '',
  port: 587,
  username: '',
  password: '',
  passwordConfigured: false,
  fromAddress: '',
  fromName: 'ZFile',
  securityMode: 'STARTTLS',
  connectionTimeoutMs: 5000,
  readTimeoutMs: 10000,
  writeTimeoutMs: 10000,
  configured: false,
  emailLoginEnabled: false,
  registrationEmailVerificationEnabled: false,
  passwordResetEnabled: false,
})

const templateData = reactive<MailTemplateVO>({
  type: 'REGISTER_CODE',
  subject: '',
  htmlContent: '',
  textContent: '',
})

const selectedTemplateType = ref<MailTemplateType>('REGISTER_CODE')
const templateTypeLabels: Record<MailTemplateType, string> = {
  REGISTER_CODE: '注册验证码',
  LOGIN_CODE: '登录验证码',
  EMAIL_BIND_CODE: '邮箱绑定验证码',
  PASSWORD_RESET_CODE: '密码重置验证码',
}
const templateTypeLabel = computed(() => templateTypeLabels[selectedTemplateType.value])

const readServiceDraft = () => ({
  host: mailConfig.host,
  port: mailConfig.port,
  username: mailConfig.username,
  password: mailConfig.password,
  fromAddress: mailConfig.fromAddress,
  fromName: mailConfig.fromName,
  securityMode: mailConfig.securityMode,
  connectionTimeoutMs: mailConfig.connectionTimeoutMs,
  emailLoginEnabled: mailConfig.emailLoginEnabled,
  registrationEmailVerificationEnabled: mailConfig.registrationEmailVerificationEnabled,
  passwordResetEnabled: mailConfig.passwordResetEnabled,
})

const { dirty, hasSaved, markSaved, getSaved } = useSnapshotDirty(
  () => ({ service: readServiceDraft(), template: templateData }),
  { paused: loadingConfig }
)

const serviceChanges = useSettingFieldChanges(
  mailConfig,
  () => (getSaved()?.service as MailConfigVO | undefined) ?? null,
  MAIL_SERVICE_ROW_FIELDS
)
const templateChanges = useSettingFieldChanges(
  templateData,
  () => getSaved()?.template ?? null,
  MAIL_TEMPLATE_ROW_FIELDS
)

const isServiceRow = (name: MailRowName): name is keyof typeof MAIL_SERVICE_ROW_FIELDS =>
  name in MAIL_SERVICE_ROW_FIELDS

const validation = useSaveValidation<MailRowName>(() => {
  const errors: Partial<Record<MailRowName, string>> = {}
  const changed = serviceChanges.changed.value
  if (MAIL_SECTION_ROWS['mail-smtp'].some((row) => changed[row])) {
    if (!mailConfig.host?.trim()) errors.host = '请输入 SMTP 主机。'
    if (!mailConfig.port) errors.port = '请输入端口。'
    if (!mailConfig.fromAddress?.trim()) errors.fromAddress = '请输入发信邮箱。'
  }
  if (tabChanged('template') && !templateData.htmlContent?.includes('{{code}}')) {
    errors.htmlContent = '正文需要包含 {{code}}，否则收件人看不到验证码。'
  }
  return errors
})

const tabChanged = (tab: 'service' | 'template') =>
  Object.values((tab === 'service' ? serviceChanges : templateChanges).changed.value).some(Boolean)

const switchToErrorTab = () => {
  const errorTab = tabHasError('service') ? 'service' : 'template'
  if (!tabHasError(activeTab.value as 'service' | 'template') && activeTab.value !== errorTab) {
    switchTab(errorTab)
  }
}

const tabDot = (tab: 'service' | 'template') => {
  if (tabHasError(tab)) return { dot: 'bg-danger', dotLabel: '有需要修正的项' }
  if (tabChanged(tab)) return { dot: 'bg-zp', dotLabel: '有未保存的修改' }
  return {}
}

const locateError = () => {
  switchToErrorTab()
  focusFirstSettingError()
}

const tabHasError = (tab: 'service' | 'template') =>
  (Object.keys(validation.errors.value) as MailRowName[]).some(
    (name) => isServiceRow(name) === (tab === 'service')
  )

provideMailFieldChanges({
  rowState: (name) =>
    isServiceRow(name) ? serviceChanges.rowBinding(name) : templateChanges.rowBinding(name),
  sections: MAIL_SECTION_ROWS,
  rowError: (name) => validation.errorOf(name),
  errorOf: (name) => validation.errorOf(name),
})

let connectionRequestId = 0

watch(
  () => [
    mailConfig.host,
    mailConfig.port,
    mailConfig.securityMode,
    mailConfig.username,
    mailConfig.password,
  ],
  () => {
    connectionRequestId++
    testingConnection.value = false
    connectionResult.value = null
  }
)

const previewHtml = computed(() =>
  templateData.htmlContent
    ? templateData.htmlContent
        .replaceAll('{{siteName}}', storageConfigStore.globalConfig?.siteName || 'ZFile')
        .replaceAll('{{code}}', '123456')
        .replaceAll('{{expireMinutes}}', '10')
        .replaceAll('{{email}}', 'name@example.com')
    : '<div style="padding: 20px; color: #999; font-size: 13px; text-align: center;">暂无邮件内容</div>'
)

const loadAllData = async () => {
  loadingConfig.value = true
  try {
    const [configRes, templateRes] = await Promise.all([
      loadMailConfigReq(),
      loadMailTemplateReq(selectedTemplateType.value),
    ])

    Object.assign(mailConfig, configRes.data, { password: '' })
    Object.assign(templateData, templateRes.data)

    markSaved()
    console.log('[AdminMail] 邮件服务配置与模板加载成功')
  } catch (err) {
    console.error('[AdminMail] 加载邮件配置失败:', err)
  } finally {
    loadingConfig.value = false
  }
}

const changeTemplateType = async (type: MailTemplateType) => {
  if (loadingTemplate.value || saving.value || type === selectedTemplateType.value) return
  if (
    templateChanges.countChanged(
      MAIL_SECTION_ROWS['mail-template'] as (keyof typeof MAIL_TEMPLATE_ROW_FIELDS)[]
    ) > 0
  ) {
    try {
      await MessageBox.confirm(
        `「${templateTypeLabel.value}」模板有未保存的修改，切换后这些修改会丢失。`,
        '切换邮件模板',
        {
          type: 'warning',
          danger: true,
          confirmButtonText: '放弃修改并切换',
          cancelButtonText: '继续编辑',
        }
      )
    } catch {
      return
    }
  }
  loadingTemplate.value = true
  try {
    const res = await loadMailTemplateReq(type)
    selectedTemplateType.value = type
    Object.assign(templateData, res.data)
    const saved = getSaved()
    if (saved) markSaved({ ...saved, template: { ...templateData } })
    console.log(`[AdminMail] 加载模板类型: ${type}`)
  } catch (err) {
    console.error(`[AdminMail] 加载模板失败 (${type}):`, err)
  } finally {
    loadingTemplate.value = false
  }
}

const resetToSaved = () => {
  const saved = getSaved()
  if (!saved) return
  Object.assign(mailConfig, saved.service)
  Object.assign(templateData, saved.template)
  validation.reset()
  toast.info('已恢复为保存前状态')
  console.log('[AdminMail] 已回滚配置至快照')
}

const mailPayload = () => ({
  ...mailConfig,
  password: mailConfig.password || undefined,
  clearPassword: !mailConfig.username || undefined,
})

const reloadService = async () => {
  const saved = getSaved()
  if (!saved || loadingConfig.value) return false
  if (refreshFailed.value) loadingConfig.value = true
  try {
    const { data } = await loadMailConfigReq()
    Object.assign(mailConfig, data, { password: '' })
    markSaved({ service: readServiceDraft(), template: saved.template })
    refreshFailed.value = false
    return true
  } catch {
    refreshFailed.value = true
    return false
  } finally {
    loadingConfig.value = false
  }
}

const saveDisabled = computed(() => loadingTemplate.value || refreshFailed.value || !hasSaved.value)
const handleSave = async () => {
  if (saving.value || saveDisabled.value) return
  if (!validation.validate()) {
    switchToErrorTab()
    return
  }

  saving.value = true
  try {
    const saved = getSaved()
    if (!saved || !dirty.value) return
    if (tabChanged('service')) {
      const draft = readServiceDraft()
      const payload: Partial<MailConfigVO> = changedFields(draft, saved.service)
      if ('username' in payload && !draft.username) payload.clearPassword = true
      await updateMailConfigReq(payload)
      mailConfig.password = ''
      markSaved({ service: readServiceDraft(), template: saved.template })
      if (!(await reloadService())) return
    }
    if (tabChanged('template')) {
      await updateMailTemplateReq(selectedTemplateType.value, { ...templateData })
      markSaved()
    }
    toast.success('邮件配置已保存')
  } catch (err) {
    console.error('[AdminMail] 保存配置失败:', err)
  } finally {
    saving.value = false
  }
}

const testConnection = async () => {
  if (!mailConfig.host?.trim() || !mailConfig.port) {
    connectionResult.value = { ok: false, message: '请先填写 SMTP 服务器和端口。' }
    return
  }
  const requestId = ++connectionRequestId
  testingConnection.value = true
  connectionResult.value = null
  try {
    await testMailConnectionReq(mailPayload())
    if (requestId !== connectionRequestId) return
    connectionResult.value = {
      ok: true,
      message: `连接成功 · ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`,
    }
    console.log('[AdminMail] SMTP 连接测试成功')
  } catch (err) {
    if (requestId !== connectionRequestId) return
    connectionResult.value = {
      ok: false,
      message: `连接失败：${getErrorMessage(err, '请检查服务器、端口和账号')}`,
    }
    console.error('[AdminMail] SMTP 连接测试失败:', err)
  } finally {
    if (requestId === connectionRequestId) testingConnection.value = false
  }
}

const sendTest = async (recipient: string) => {
  await sendTestMailReq({
    ...mailPayload(),
    recipient,
    templateSubject: templateData.subject,
    templateHtmlContent: templateData.htmlContent,
    templateTextContent: templateData.textContent,
  })
  console.log('[AdminMail] 发送测试邮件成功')
}

useUnsavedChangesGuard(dirty, {
  saving: saving,
  loading: loadingConfig,
  saveDisabled,
  save: handleSave,
})

onMounted(() => {
  loadAllData()
})
</script>

<style scoped>
.zf-mail-service {
  container-type: inline-size;
}

.zf-mail-service__grid {
  @apply grid items-start gap-5;
}

@container (min-width: 50rem) {
  .zf-mail-service__grid {
    grid-template-columns: minmax(0, 1.9fr) minmax(17rem, 1fr);
  }

  .zf-mail-service__uses {
    @apply sticky top-4;
    grid-area: 1 / 2;
  }
}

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

.zf-actions-morph-enter-active,
.zf-actions-morph-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}
.zf-actions-morph-enter-from {
  opacity: 0;
  transform: translateY(-4px);
}
.zf-actions-morph-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 邮件服务
</route>
