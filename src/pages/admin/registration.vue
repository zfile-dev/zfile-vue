<template>
  <div class="space-y-6">
    <AdminSettingSkeleton
      v-if="loadingConfig"
      :groups="[{ header: false, rows: ['switch', 'block', 'input', 'block', 'input'] }]"
      save-bar
    >
      <AdminPageHeader :title="PAGE_TITLE" />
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
      save-button-text="保存注册设置"
      @reset="resetToSaved"
      @save="handleSave"
    >
      <AdminPageHeader :title="PAGE_TITLE" />

      <AdminStatusCard
        id="registration-enabled"
        title="开放注册功能"
        :status-text="config.registrationEnabled ? '已启用' : '未启用'"
        :tone="config.registrationEnabled ? 'success' : 'neutral'"
        :icon="UserPlusIcon"
      >
        <template #description>
          {{
            config.registrationEnabled
              ? '访客可在登录页自行注册账号。'
              : '关闭后登录页隐藏注册入口，仅管理员可创建账号。'
          }}
        </template>
        <template #action>
          <el-switch
            :id="`${formId}-enabled`"
            v-model="config.registrationEnabled"
            aria-label="开放注册功能"
          />
        </template>
      </AdminStatusCard>

      <AdminSettingGroup id="registration-open" variant="card">
        <template v-if="showGuardRows">
          <AdminSettingRow
            title="注册时要求"
            description="建议至少开启一项，防止批量注册。"
            block
            data-admin-search-keywords="邀请码 图形验证码 Cloudflare Turnstile 邮箱验证码"
            v-bind="rowBinding('guards')"
          >
            <AdminCheckCardGroup
              v-model="guardSelection"
              :options="guardOptions"
              label="注册时要求"
              class="sm:grid-cols-2"
              test-id-prefix="admin-registration-guard"
            >
              <template #description="{ option }">
                <span
                  v-if="option.value === 'registrationEmailVerificationEnabled'"
                  id="registration-email-verification"
                  aria-hidden="true"
                  class="pointer-events-none absolute inset-0 rounded-zf-lg"
                ></span>
                <template v-if="option.disabled">
                  需先配置发信服务 ·
                  <router-link to="/admin/mail-setting" class="link">前往配置</router-link>
                </template>
                <template v-else>{{ option.description }}</template>
              </template>
            </AdminCheckCardGroup>
            <template v-if="isCompletelyUnprotected" #extra>
              <ZInfoCard type="warning" size="sm" title="当前为完全开放注册">
                未启用任何防刷手段，存在被批量注册的风险，建议至少开启一项。
              </ZInfoCard>
            </template>
          </AdminSettingRow>

          <AdminSettingRow v-if="config.registrationInviteRequired" title="邀请码" block>
            <template #title>
              <span class="inline-flex items-center gap-2">
                <span
                  class="flex h-6 w-6 shrink-0 items-center justify-center rounded-zf-sm bg-zp/10 text-zp"
                >
                  <KeyIcon class="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span class="font-semibold">邀请码</span>
              </span>
            </template>
            <div :class="NESTED_ROWS_CLASS">
              <AdminSettingRow title="剩余可注册次数" control-width="auto">
                <span
                  class="text-sm"
                  :class="availableUses === 0 ? 'text-warning' : 'text-secondary'"
                >
                  <strong class="font-mono">{{ availableUses ?? '—' }}</strong>
                  次{{ availableUses === 0 ? '，新用户暂时无法注册' : '' }}
                </span>
                <el-button link type="primary" @click="assetDialogVisible = true">
                  管理邀请码
                </el-button>
              </AdminSettingRow>
            </div>
          </AdminSettingRow>
        </template>

        <AdminSettingRow
          v-if="config.registrationTurnstileEnabled && showGuardRows"
          title="Cloudflare Turnstile"
          class="zf-admin-turnstile-row"
          data-admin-search-anchor="注册时要求"
          block
        >
          <template #title>
            <span class="inline-flex items-center gap-2">
              <span
                class="flex h-6 w-6 shrink-0 items-center justify-center rounded-zf-sm bg-zp/10 text-zp"
              >
                <ShieldCheckIcon class="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span class="font-semibold">Cloudflare Turnstile</span>
            </span>
          </template>
          <template #description>
            <span class="block pl-8 text-xs leading-5"
              >在 Cloudflare 控制台创建 Turnstile 站点后获得。</span
            >
          </template>
          <div class="min-[400px]:pl-8">
            <AdminSettingFieldRow class="!py-0">
              <AdminSettingField
                label="Site Key"
                :label-for="`${formId}-site-key`"
                required
                v-bind="rowBinding('turnstileSiteKey')"
              >
                <el-input
                  :id="`${formId}-site-key`"
                  v-model.trim="config.registrationTurnstileSiteKey"
                  placeholder="Cloudflare Turnstile Site Key"
                  clearable
                />
              </AdminSettingField>
              <AdminSettingField
                label="Secret Key"
                :label-for="`${formId}-secret-key`"
                required
                v-bind="rowBinding('turnstileSecret')"
              >
                <template v-if="config.registrationTurnstileSecretConfigured" #action>
                  <el-checkbox
                    v-model="config.clearRegistrationTurnstileSecretKey"
                    size="small"
                    class="!h-5"
                  >
                    清空已保存的密钥
                  </el-checkbox>
                </template>
                <el-input
                  :id="`${formId}-secret-key`"
                  v-model.trim="config.registrationTurnstileSecretKey"
                  type="password"
                  show-password
                  :disabled="config.clearRegistrationTurnstileSecretKey"
                  :placeholder="
                    config.registrationTurnstileSecretConfigured
                      ? '已保存，留空表示不修改'
                      : 'Cloudflare Turnstile Secret Key'
                  "
                />
              </AdminSettingField>
              <AdminSettingField
                v-if="isTurnstileVerificationRequired"
                label="配置验证"
                required
                hint="配置有变动，保存前需完成一次验证。"
                :error="validation.errorOf('turnstileVerify')"
              >
                <div class="flex flex-col items-start gap-1">
                  <div v-if="turnstileError" class="text-sm text-danger" role="alert">
                    {{ turnstileError }}
                    <el-button link type="primary" @click="retryTurnstile">重试</el-button>
                  </div>
                  <div ref="turnstileContainerRef" class="min-h-16 w-full min-w-0" />
                  <div v-if="turnstileLoading" class="text-sm text-secondary">
                    正在加载 Turnstile…
                  </div>
                </div>
              </AdminSettingField>
            </AdminSettingFieldRow>
          </div>
        </AdminSettingRow>

        <AdminSettingRow
          v-if="
            config.registrationEnabled &&
            config.mailConfigured &&
            config.registrationEmailVerificationEnabled
          "
          title="邮箱验证码"
          data-admin-search-anchor="注册时要求"
          block
        >
          <template #title>
            <span class="inline-flex items-center gap-2">
              <span
                class="flex h-6 w-6 shrink-0 items-center justify-center rounded-zf-sm bg-zp/10 text-zp"
              >
                <EnvelopeIcon class="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span class="font-semibold">邮箱验证码</span>
            </span>
          </template>
          <template #description>
            <span class="block pl-8 text-xs leading-5"
              >验证码通过「邮件服务」中配置的 SMTP 发送。</span
            >
          </template>
          <div class="pl-8">
            <AdminSettingFieldRow class="!py-0">
              <AdminSettingField
                label="验证码有效期"
                :label-for="`${formId}-code-expire`"
                v-bind="rowBinding('emailCodeExpire')"
              >
                <el-input-number
                  :id="`${formId}-code-expire`"
                  v-model="config.registrationEmailCodeExpireMinutes"
                  v-bind="emailExpiry"
                  :controls="false"
                  align="left"
                  class="!w-full"
                >
                  <template #suffix>分钟</template>
                </el-input-number>
              </AdminSettingField>
              <AdminSettingField
                label="重发间隔"
                :label-for="`${formId}-code-resend`"
                v-bind="rowBinding('emailCodeResend')"
              >
                <el-input-number
                  :id="`${formId}-code-resend`"
                  v-model="config.registrationEmailCodeResendSeconds"
                  v-bind="emailResend"
                  :controls="false"
                  align="left"
                  class="!w-full"
                >
                  <template #suffix>秒</template>
                </el-input-number>
              </AdminSettingField>
            </AdminSettingFieldRow>
          </div>
        </AdminSettingRow>

        <AdminSettingRow
          title="新用户默认权限"
          description="新用户会复制这份权限模板，之后修改不影响已注册用户。"
          control-width="auto"
        >
          <router-link to="/admin/user-edit/0" class="link inline-flex items-center text-sm">
            前往配置模板
            <i-heroicons-arrow-right class="ml-1 h-4 w-4" aria-hidden="true" />
          </router-link>
        </AdminSettingRow>
      </AdminSettingGroup>

      <InviteAssetDialog v-model="assetDialogVisible" @batches-updated="availableUses = $event" />
    </AdminSettingLayout>

    <AdminLocateHint v-if="locationHint" v-bind="locationHint" @close="clearLocation" />
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminStatusCard from '~/components/admin/shared/AdminStatusCard.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import AdminSettingFieldRow from '~/components/admin/shared/AdminSettingFieldRow.vue'
import AdminCheckCardGroup from '~/components/admin/shared/AdminCheckCardGroup.vue'
import type { AdminCheckCardOption } from '~/types/admin/check-card'
import ZInfoCard from '~/components/ZInfoCard.vue'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import InviteAssetDialog from '~/components/admin/registration/InviteAssetDialog.vue'
import useSettingsTurnstile from '~/composables/admin/useSettingsTurnstile'
import { changedFields } from '~/composables/admin/useSnapshotDirty'
import AdminLocateHint from '~/components/admin/shared/AdminLocateHint.vue'
import useAdminLocate from '~/composables/admin/useAdminLocate'
import AdminConfigLoadError from '~/components/admin/shared/AdminConfigLoadError.vue'
import useAdminSettingsForm from '~/composables/admin/useAdminSettingsForm'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import { inIntegerRange } from '~/composables/admin/settingValidation'
import useSaveValidation from '~/composables/admin/useSaveValidation'
import {
  loadRegistrationConfigReq,
  updateRegistrationConfigReq,
  type RegistrationConfigVO,
} from '~/api/admin/admin-registration'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import EnvelopeIcon from '~icons/heroicons/envelope'
import KeyIcon from '~icons/heroicons/key'
import PhotoIcon from '~icons/heroicons/photo'
import UserPlusIcon from '~icons/heroicons/user-plus'

const PAGE_TITLE = '注册与账号来源'

const formId = useId()

const emailExpiry = { min: 5, max: 30 }
const emailResend = { min: 30, max: 300 }
const ROW_FIELDS = {
  enabled: ['registrationEnabled'],
  guards: [
    'registrationInviteRequired',
    'registrationImageCaptchaEnabled',
    'registrationTurnstileEnabled',
    'registrationEmailVerificationEnabled',
  ],
  turnstileSiteKey: ['registrationTurnstileSiteKey'],
  turnstileSecret: ['registrationTurnstileSecretKey', 'clearRegistrationTurnstileSecretKey'],
  emailCodeExpire: ['registrationEmailCodeExpireMinutes'],
  emailCodeResend: ['registrationEmailCodeResendSeconds'],
} as const satisfies Record<string, readonly (keyof RegistrationConfigVO)[]>

const NESTED_ROWS_CLASS =
  'mt-1 divide-y divide-dashed divide-border-light pl-8 [--zf-admin-setting-row-px-sm:0px] [--zf-admin-setting-row-px:0px]'

type GuardKey =
  | 'registrationInviteRequired'
  | 'registrationImageCaptchaEnabled'
  | 'registrationTurnstileEnabled'
  | 'registrationEmailVerificationEnabled'

const guardOptions = computed<AdminCheckCardOption<GuardKey>[]>(() => [
  {
    value: 'registrationInviteRequired',
    title: '邀请码',
    description: '持有邀请码才能注册',
    icon: KeyIcon,
  },
  {
    value: 'registrationImageCaptchaEnabled',
    title: '图形验证码',
    description: '注册时输入图片中的字符',
    icon: PhotoIcon,
  },
  {
    value: 'registrationTurnstileEnabled',
    title: 'Cloudflare Turnstile',
    description: 'Cloudflare 的无感人机验证',
    icon: ShieldCheckIcon,
  },
  {
    value: 'registrationEmailVerificationEnabled',
    title: '邮箱验证码',
    description: '向注册邮箱发送验证码',
    icon: EnvelopeIcon,
    disabled: !config.mailConfigured,
  },
])

const guardSelection = computed<GuardKey[]>({
  get: () => guardOptions.value.filter((option) => config[option.value]).map((o) => o.value),
  set: (keys) => {
    guardOptions.value.forEach((option) => {
      config[option.value] = keys.includes(option.value)
    })
  },
})

const assetDialogVisible = ref(false)
const availableUses = ref<number | null>(null)

const config = reactive<RegistrationConfigVO>({
  registrationEnabled: false,
  registrationEmailVerificationEnabled: false,
  registrationInviteRequired: false,
  registrationImageCaptchaEnabled: false,
  registrationTurnstileEnabled: false,
  registrationTurnstileSiteKey: '',
  registrationTurnstileSecretKey: '',
  registrationTurnstileSecretConfigured: false,
  clearRegistrationTurnstileSecretKey: false,
  registrationEmailCodeExpireMinutes: 10,
  registrationEmailCodeResendSeconds: 60,
  mailConfigured: false,
})

const isCompletelyUnprotected = computed(() => {
  return (
    config.registrationEnabled &&
    !config.registrationInviteRequired &&
    !config.registrationImageCaptchaEnabled &&
    !config.registrationTurnstileEnabled &&
    !config.registrationEmailVerificationEnabled
  )
})

const {
  loading: loadingConfig,
  saving,
  dirty,
  getSaved,
  loadError,
  retryLoad,
  resetToSaved,
  handleSave,
  saved: savedConfig,
} = useAdminSettingsForm({
  draft: () => config,
  successMessage: '注册设置已保存',
  load: async () => {
    const { data } = await loadRegistrationConfigReq()
    if (typeof data?.registrationEnabled !== 'boolean') throw new Error('注册设置响应格式不正确')
    Object.assign(config, data, {
      registrationTurnstileSecretKey: '',
      clearRegistrationTurnstileSecretKey: false,
    })
  },
  validate: () => validation.validate(),
  afterReset: () => {
    validation.reset()
    void resetTurnstile()
  },
  onWriteError: () => {
    if (verificationToken.value) void resetTurnstile()
  },
  save: (saved, reload) => {
    const update = changedFields(config, saved)
    if (
      update.clearRegistrationTurnstileSecretKey ||
      !update.registrationTurnstileSecretKey?.trim()
    )
      delete update.registrationTurnstileSecretKey
    if (verificationToken.value) update.registrationTurnstileToken = verificationToken.value
    return updateRegistrationConfigReq(update, reload)
  },
})

const route = useRoute()

const { locate, hint: locationHint, clear: clearLocation } = useAdminLocate()
watch(
  [() => route.hash, () => !loadingConfig.value && !!savedConfig.value],
  ([hash, loaded]) => {
    clearLocation()
    if (!loaded || !['#registration-enabled', '#registration-email-verification'].includes(hash))
      return
    const email = hash === '#registration-email-verification' && config.registrationEnabled
    const id = email ? 'registration-email-verification' : 'registration-enabled'
    const message = email
      ? config.mailConfigured
        ? '在这里设置注册时是否需要邮箱验证码。'
        : '请先在邮件设置中配置发信服务。'
      : config.registrationEnabled
        ? '在这里设置是否允许访客自行注册。'
        : '先开放注册，再设置邮箱验证码。'
    locate(() => document.getElementById(id), { message })
  },
  { immediate: true, flush: 'post' }
)

const {
  turnstileContainerRef,
  turnstileLoading,
  turnstileError,
  retryTurnstile,
  isTurnstileVerificationRequired,
  verificationToken,
  errors: turnstileValidation,
  resetTurnstile,
} = useSettingsTurnstile('registration_config', () => ({
  enabled: config.registrationTurnstileEnabled,
  site: config.registrationTurnstileSiteKey,
  secret: config.registrationTurnstileSecretKey,
  configured: config.registrationTurnstileSecretConfigured,
  clear: config.clearRegistrationTurnstileSecretKey,
  savedEnabled: savedConfig.value?.registrationTurnstileEnabled,
  savedSite: savedConfig.value?.registrationTurnstileSiteKey,
}))

const fieldChanges = useSettingFieldChanges(config, getSaved, ROW_FIELDS)

type RegistrationErrorName = keyof typeof ROW_FIELDS | 'turnstileVerify'

const validation = useSaveValidation<RegistrationErrorName>(() => {
  const errors: Partial<Record<RegistrationErrorName, string>> = {}
  const update = changedFields(config, savedConfig.value ?? config)
  if (
    'registrationEmailCodeExpireMinutes' in update &&
    !inIntegerRange(update.registrationEmailCodeExpireMinutes, emailExpiry.min, emailExpiry.max)
  )
    errors.emailCodeExpire = '验证码有效期须为 5 到 30 分钟的整数。'
  if (
    'registrationEmailCodeResendSeconds' in update &&
    !inIntegerRange(update.registrationEmailCodeResendSeconds, emailResend.min, emailResend.max)
  )
    errors.emailCodeResend = '重发间隔须为 30 到 300 秒的整数。'
  if (
    update.registrationEnabled ||
    'registrationTurnstileEnabled' in update ||
    fieldChanges.changed.value.turnstileSiteKey ||
    fieldChanges.changed.value.turnstileSecret
  ) {
    Object.assign(errors, turnstileValidation.value)
  }
  return errors
})

const showGuardRows = computed(
  () =>
    config.registrationEnabled ||
    isTurnstileVerificationRequired.value ||
    validation.errorCount.value > 0
)

const rowBinding = (name: keyof typeof ROW_FIELDS) => ({
  ...fieldChanges.rowBinding(name),
  error: validation.errorOf(name),
})
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 注册与账号来源
</route>
