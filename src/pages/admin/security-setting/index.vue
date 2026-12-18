<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="loadingConfig"
      :groups="[
        { rows: ['switch', 'input', 'switch', 'switch', 'switch'] },
        { rows: ['input', 'switch'] },
        { rows: ['switch', 'block', 'switch', 'input', 'input'] },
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
      :save-error-count="validation.errorCount.value"
      save-button-text="保存安全设置"
      @reset="resetToSaved"
      @save="handleSave"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <AdminSettingAnchorNav :items="anchorNavItems" />

      <div class="space-y-8">
        <LoginMethodSection v-model:config="config" />
        <BruteForceSection
          ref="botDefenseSectionRef"
          v-model:config="config"
          :saved-config="savedSecurityConfig"
          :client-ip="clientIp"
          class="scroll-mt-16"
        />
        <PasswordSessionSection v-model:config="config" class="scroll-mt-16" />
      </div>
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import LinkIcon from '~icons/heroicons/link'
import ArrowRightOnRectangleIcon from '~icons/heroicons/arrow-right-on-rectangle'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import KeyIcon from '~icons/heroicons/key'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminSettingAnchorNav from '~/components/admin/shared/AdminSettingAnchorNav.vue'
import LoginMethodSection from './components/LoginMethodSection.vue'
import BruteForceSection from './components/BruteForceSection.vue'
import PasswordSessionSection from './components/PasswordSessionSection.vue'

import {
  loadSecurityConfigReq,
  loadSessionConfigReq,
  updateSecurityPageReq,
  updateSecuritySettingReq,
  getClientIpReq,
} from '~/api/admin/admin-setting'
import { getWebAuthnEnvironmentStatus } from '~/utils/webauthn'
import AdminConfigLoadError from '~/components/admin/shared/AdminConfigLoadError.vue'
import useAdminSettingsForm from '~/composables/admin/useAdminSettingsForm'
import { changedFields } from '~/composables/admin/useSnapshotDirty'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import { inIntegerRange } from '~/composables/admin/settingValidation'
import useSaveValidation from '~/composables/admin/useSaveValidation'
import {
  provideSecurityFieldChanges,
  SECURITY_ROW_FIELDS,
  SECURITY_NUMBERS,
  SECURITY_SECTION_HUES,
  SECURITY_SECTION_ROWS,
  type SecurityErrorName,
} from './security-fields'
import type { SecurityPageConfig } from '~/types/admin-setting'

import { getUserListReq } from '~/api/admin/admin-user'
import MessageBox from '~/components/messageBox/messageBox'
const PAGE_TITLE = '登录安全'

const passkeyEnvironment = getWebAuthnEnvironmentStatus()

const clientIp = ref('')

const botDefenseSectionRef = ref<InstanceType<typeof BruteForceSection>>()

const anchorItems = [
  { id: 'security-setting-login', label: '登录方式', icon: ArrowRightOnRectangleIcon },
  { id: 'security-setting-entry', label: '登录入口', icon: LinkIcon },
  { id: 'security-setting-defense', label: '登录防护', icon: ShieldCheckIcon },
  { id: 'security-setting-password', label: '密码与会话', icon: KeyIcon },
]

const config = reactive<SecurityPageConfig>({
  passwordLoginEnable: true,
  showLogin: true,
  secureLoginEntry: '',
  loginCaptchaMode: 'off',
  loginCaptchaFailThreshold: 3,
  loginCaptchaResetWindowMinutes: 10,
  loginIpLockEnabled: false,
  loginIpFailThreshold: 5,
  loginIpFailWindowMinutes: 10,
  loginIpLockMinutes: 15,
  loginTurnstileEnable: false,
  loginTurnstileSiteKey: '',
  loginTurnstileSecretConfigured: false,
  loginTurnstileSecretKey: '',
  clearLoginTurnstileSecretKey: false,
  passkeyEnable: false,
  passkeyAutoLogin: false,
  twoFactorEnable: false,
  passwordMinStrength: 3,
  passwordExpireDays: 0,
  passwordHistoryCount: 3,
  passwordMinLength: 8,
  passwordChangeLogoutSessions: true,
  sessionExpireOptions: [0, 60, 1440, 10080, 43200, -1],
  sessionExpireDefault: 0,
})

const {
  loading: loadingConfig,
  saving,
  dirty,
  getSaved,
  loadError,
  retryLoad,
  resetToSaved,
  handleSave: persistSettings,
  saved: savedSecurityConfig,
} = useAdminSettingsForm({
  draft: () => config,
  successMessage: '安全设置已保存',
  load: async () => {
    const [security, session] = await Promise.all([loadSecurityConfigReq(), loadSessionConfigReq()])
    Object.assign(config, security.data, session.data, {
      loginTurnstileSecretKey: '',
      clearLoginTurnstileSecretKey: false,
    })
  },
  validate: () => validation.validate(),
  afterReset: () => {
    botDefenseSectionRef.value?.resetTurnstile?.()
    validation.reset()
  },
  onWriteError: () => {
    if (botDefenseSectionRef.value?.verificationToken)
      void botDefenseSectionRef.value.resetTurnstile()
  },
  save: (saved, reload) => {
    const diff = changedFields(config, saved)
    const { sessionExpireOptions, sessionExpireDefault, ...security } = diff
    if (security.clearLoginTurnstileSecretKey || !security.loginTurnstileSecretKey?.trim())
      delete security.loginTurnstileSecretKey
    const token = botDefenseSectionRef.value?.verificationToken
    if (token) security.loginTurnstileToken = token
    if (sessionExpireOptions === undefined && sessionExpireDefault === undefined)
      return updateSecuritySettingReq(security, reload)
    return updateSecurityPageReq(
      {
        security,
        session: {
          sessionExpireOptions: config.sessionExpireOptions,
          sessionExpireDefault: config.sessionExpireDefault,
        },
      },
      reload
    )
  },
})

const fieldChanges = useSettingFieldChanges(config, getSaved, SECURITY_ROW_FIELDS)

const validation = useSaveValidation<SecurityErrorName>(() => {
  const errors: Partial<Record<SecurityErrorName, string>> = {}
  const update = changedFields(config, savedSecurityConfig.value ?? config)
  const secureEntry = update.secureLoginEntry ?? ''
  if (secureEntry && !/^[A-Za-z0-9_-]+$/.test(secureEntry)) {
    errors.loginEntry = '只能包含字母、数字、短横线和下划线。'
  } else if (secureEntry.length > 32) {
    errors.loginEntry = '不能超过 32 个字符。'
  }

  const fields = fieldChanges.changed.value
  if (fields.turnstile || fields.turnstileSiteKey || fields.turnstileSecret) {
    Object.assign(errors, botDefenseSectionRef.value?.errors)
  }
  for (const key of Object.keys(SECURITY_NUMBERS) as (keyof typeof SECURITY_NUMBERS)[]) {
    const {
      row,
      label,
      bounds: { min, max },
    } = SECURITY_NUMBERS[key]
    if (key in update && !inIntegerRange(update[key], min, max))
      errors[row] = `${label}须为 ${min} 到 ${max} 之间的整数。`
  }
  if (fields.sessionExpire) {
    const options = config.sessionExpireOptions
    if (
      !options?.length ||
      options.some((v) => !inIntegerRange(v, -1, 2147483647)) ||
      !options.includes(config.sessionExpireDefault)
    ) {
      errors.sessionExpire = '会话有效期仅允许 -1、0 或正整数，默认时长必须在选项中。'
    }
  }

  const enablingPasskey = config.passkeyEnable && savedSecurityConfig.value?.passkeyEnable !== true
  if (enablingPasskey && !passkeyEnvironment.available) {
    errors.passkey = passkeyEnvironment.message
  }
  return errors
})

const { sectionChanged } = provideSecurityFieldChanges({
  rowState: fieldChanges.rowBinding,
  sections: SECURITY_SECTION_ROWS,
  rowVisible: (name) =>
    (name !== 'turnstileSiteKey' && name !== 'turnstileSecret') || config.loginTurnstileEnable,
  rowError: validation.errorOf,
  errorOf: validation.errorOf,
})

const anchorNavItems = computed(() =>
  anchorItems.map((item) => ({
    ...item,
    hue: SECURITY_SECTION_HUES[item.id],
    changed: sectionChanged(item.id) > 0,
  }))
)

const handleSave = async () => {
  const disabled: string[] = []
  if (!config.passwordLoginEnable && savedSecurityConfig.value?.passwordLoginEnable)
    disabled.push('password')
  if (!config.passkeyEnable && savedSecurityConfig.value?.passkeyEnable) disabled.push('passkey')
  if (disabled.length) {
    const { data } = await getUserListReq()
    const affected = data.filter(
      (u) =>
        u.id > 0 &&
        u.id !== 2 &&
        !u.ldapManaged &&
        u.enable &&
        u.availableLoginMethods?.some((m) => disabled.includes(m))
    )
    const locked = affected.filter((u) =>
      u.availableLoginMethods?.every((m) => disabled.includes(m))
    )
    const ok = await MessageBox.confirm(
      '当前有 ' +
        affected.length +
        ' 个启用账号可使用这些登录方式，其中 ' +
        locked.length +
        ' 个账号将失去现有的全部登录方式。相关会话会立即退出。',
      '确认关闭登录方式？',
      { confirmButtonText: '确认关闭', cancelButtonText: '取消', type: 'warning' }
    )
      .then(() => true)
      .catch(() => false)
    if (!ok) return
  }
  await persistSettings()
}

const loadClientIp = async () => {
  try {
    const res = await getClientIpReq()
    clientIp.value = (res.data as string) || ''
  } catch (err) {
    console.error('[AdminSecurity] 获取客户端 IP 失败:', err)
  }
}

onMounted(loadClientIp)
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 登录安全
</route>
