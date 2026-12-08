<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="loadingConfig"
      :groups="[
        { rows: ['input', 'switch', 'switch', 'input'] },
        { rows: ['block', 'switch', 'input', 'input'] },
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
      :save-error-count="validation.errorCount.value"
      save-button-text="保存安全设置"
      @reset="resetToSaved"
      @save="handleSave"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <AdminSettingAnchorNav :items="anchorNavItems" />

      <div class="space-y-8">
        <LoginMethodSection v-model:config="config" class="scroll-mt-16" />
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
  getClientIpReq,
} from '~/api/admin/admin-setting'
import { getWebAuthnEnvironmentStatus } from '~/utils/webauthn'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import useSaveValidation from '~/composables/admin/useSaveValidation'
import {
  provideSecurityFieldChanges,
  SECURITY_ROW_FIELDS,
  SECURITY_SECTION_HUES,
  SECURITY_SECTION_ROWS,
  type SecurityErrorName,
} from './security-fields'
import type { SecurityConfigVO, SessionConfigVO, SecurityPageConfig } from '~/types/admin-setting'

const PAGE_TITLE = '登录安全'

const toast = useToast()
const passkeyEnvironment = getWebAuthnEnvironmentStatus()

const loadingConfig = ref(false)
const saving = ref(false)
const clientIp = ref('')

const botDefenseSectionRef = ref<InstanceType<typeof BruteForceSection>>()

const anchorItems = [
  { id: 'security-setting-login', label: '登录入口与方式', icon: ArrowRightOnRectangleIcon },
  { id: 'security-setting-defense', label: '防暴力破解', icon: ShieldCheckIcon },
  { id: 'security-setting-password', label: '密码与会话', icon: KeyIcon },
]

const config = reactive<SecurityPageConfig>({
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
  loginTurnstileToken: '',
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

const savedSecurityConfig = ref<SecurityConfigVO | null>(null)
const savedSessionConfig = ref<SessionConfigVO | null>(null)
const { dirty, markSaved, getSaved } = useSnapshotDirty(() => config, {
  paused: loadingConfig,
})

const fieldChanges = useSettingFieldChanges(config, getSaved, SECURITY_ROW_FIELDS)

const validation = useSaveValidation<SecurityErrorName>(() => {
  const errors: Partial<Record<SecurityErrorName, string>> = {}
  const secureEntry = config.secureLoginEntry?.trim() || ''
  if (secureEntry && !/^[A-Za-z0-9_-]+$/.test(secureEntry)) {
    errors.loginEntry = '只能包含字母、数字、短横线和下划线。'
  } else if (secureEntry.length > 32) {
    errors.loginEntry = '不能超过 32 个字符。'
  }

  if (config.loginTurnstileEnable && !config.loginTurnstileSiteKey?.trim()) {
    errors.turnstileSiteKey = '请输入 Site Key。'
  }
  const isSecretRequired =
    config.loginTurnstileEnable &&
    (!config.loginTurnstileSecretConfigured || config.clearLoginTurnstileSecretKey)
  if (isSecretRequired && !config.loginTurnstileSecretKey?.trim()) {
    errors.turnstileSecret = '请输入 Secret Key。'
  }
  if (botDefenseSectionRef.value?.isTurnstileVerificationRequired && !config.loginTurnstileToken) {
    errors.turnstileVerify = '请先完成验证。'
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

const loadConfig = async () => {
  loadingConfig.value = true
  try {
    const [secRes, sessionRes] = await Promise.all([
      loadSecurityConfigReq(),
      loadSessionConfigReq(),
    ])

    const secData = secRes.data as SecurityConfigVO
    const sessionData = sessionRes.data as SessionConfigVO

    Object.assign(config, secData, sessionData, {
      loginCaptchaMode: secData.loginCaptchaMode || 'off',
      loginTurnstileSecretKey: '',
      clearLoginTurnstileSecretKey: false,
      loginTurnstileToken: '',
    })

    savedSecurityConfig.value = JSON.parse(JSON.stringify(secData))
    savedSessionConfig.value = JSON.parse(JSON.stringify(sessionData))
    markSaved()

    console.log('[AdminSecurity] 登录安全与会话配置加载成功')
  } catch (err) {
    console.error('[AdminSecurity] 加载安全配置失败:', err)
  } finally {
    loadingConfig.value = false
  }
}

const loadClientIp = async () => {
  try {
    const res = await getClientIpReq()
    clientIp.value = (res.data as string) || ''
  } catch (err) {
    console.error('[AdminSecurity] 获取客户端 IP 失败:', err)
  }
}

const resetToSaved = () => {
  const saved = getSaved()
  if (!saved) return
  Object.assign(config, saved, {
    loginTurnstileToken: '',
  })
  botDefenseSectionRef.value?.resetTurnstile?.()
  validation.reset()
  toast.info('已恢复为保存前状态')
  console.log('[AdminSecurity] 回滚至保存前状态快照')
}

const handleSave = async () => {
  if (saving.value) return
  if (!validation.validate()) return

  saving.value = true
  try {
    const securityPayload: Record<string, unknown> = {
      showLogin: config.showLogin,
      secureLoginEntry: config.secureLoginEntry?.trim() || '',
      loginCaptchaMode: config.loginCaptchaMode,
      loginCaptchaFailThreshold: config.loginCaptchaFailThreshold,
      loginCaptchaResetWindowMinutes: config.loginCaptchaResetWindowMinutes,
      loginIpLockEnabled: config.loginIpLockEnabled,
      loginIpFailThreshold: config.loginIpFailThreshold,
      loginIpFailWindowMinutes: config.loginIpFailWindowMinutes,
      loginIpLockMinutes: config.loginIpLockMinutes,
      loginTurnstileEnable: config.loginTurnstileEnable,
      loginTurnstileSiteKey: config.loginTurnstileSiteKey?.trim() || '',
      passkeyEnable: config.passkeyEnable,
      passkeyAutoLogin: config.passkeyAutoLogin,
      twoFactorEnable: config.twoFactorEnable,
      passwordMinStrength: config.passwordMinStrength,
      passwordExpireDays: config.passwordExpireDays,
      passwordHistoryCount: config.passwordHistoryCount,
      passwordMinLength: config.passwordMinLength,
      passwordChangeLogoutSessions: config.passwordChangeLogoutSessions,
    }

    const secretValue = config.loginTurnstileSecretKey?.trim() || ''
    if (config.clearLoginTurnstileSecretKey) {
      securityPayload.clearLoginTurnstileSecretKey = true
    } else if (secretValue) {
      securityPayload.loginTurnstileSecretKey = secretValue
    }

    if (botDefenseSectionRef.value?.isTurnstileVerificationRequired) {
      securityPayload.loginTurnstileToken = config.loginTurnstileToken
    }

    const sessionPayload = {
      sessionExpireOptions: config.sessionExpireOptions,
      sessionExpireDefault: config.sessionExpireDefault,
    }

    await updateSecurityPageReq({ security: securityPayload, session: sessionPayload })

    toast.success('安全设置已保存')
    await loadConfig()
  } catch (err) {
    console.error('[AdminSecurity] 保存安全设置失败:', err)
    if (botDefenseSectionRef.value?.isTurnstileVerificationRequired) {
      config.loginTurnstileToken = ''
      botDefenseSectionRef.value?.resetTurnstile?.()
    }
  } finally {
    saving.value = false
  }
}

useUnsavedChangesGuard(dirty, { saving: saving, loading: loadingConfig, save: () => handleSave() })

onMounted(() => {
  loadConfig()
  loadClientIp()
})
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 登录安全
</route>
