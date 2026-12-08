<template>
  <AdminSettingGroup
    id="security-setting-login"
    variant="card"
    :hue="SECURITY_SECTION_HUES['security-setting-login']"
    :icon="ArrowRightOnRectangleIcon"
    title="登录入口与方式"
    :changed-count="changes.sectionChanged('security-setting-login')"
  >
    <AdminSettingRow
      title="专用登录路径"
      description="留空使用默认的 /login。忘记时可在启动日志中搜索「注册安全登录入口」。"
      :label-for="`${formId}-entry`"
      control-width="lg"
      v-bind="changes.rowBinding('loginEntry')"
    >
      <el-input
        :id="`${formId}-entry`"
        v-model.trim="config.secureLoginEntry"
        placeholder="例如 admin-portal"
        clearable
        maxlength="32"
      >
        <template #prepend>/login/</template>
      </el-input>
      <template #extra>
        <div
          class="flex h-5 min-w-0 items-center gap-2 text-xs leading-5 text-secondary sm:justify-end"
        >
          <span class="shrink-0">当前生效</span>
          <code class="min-w-0 truncate font-mono text-regular" data-testid="admin-login-entry">{{
            currentLoginEntry
          }}</code>
          <ZCopyButton :text="currentLoginEntry" label="登录地址" />
        </div>
      </template>
    </AdminSettingRow>

    <AdminSettingRow
      title="首页显示登录入口"
      :description="
        disableShowLogin
          ? '已配置专用登录路径，首页入口自动关闭。'
          : '配置专用登录路径后会自动关闭。'
      "
      :label-for="`${formId}-show-login`"
      control-width="auto"
      v-bind="changes.rowBinding('showLogin')"
    >
      <el-switch
        :id="`${formId}-show-login`"
        v-model="config.showLogin"
        :disabled="disableShowLogin"
        aria-label="首页显示登录入口"
      />
    </AdminSettingRow>

    <AdminSettingRow
      title="双因素认证（2FA）"
      data-admin-search-keywords="两步验证 二次验证 MFA TOTP 动态口令"
      :label-for="`${formId}-two-factor`"
      control-width="auto"
      v-bind="changes.rowBinding('twoFactor')"
    >
      <template #description>
        用户绑定验证器 App 后，登录时额外输入动态码。管理员在<router-link
          to="/admin/my-account"
          class="text-zp hover:underline"
          >我的账户</router-link
        >中绑定。
      </template>
      <el-switch
        :id="`${formId}-two-factor`"
        v-model="config.twoFactorEnable"
        aria-label="双因素认证（2FA）"
      />
    </AdminSettingRow>

    <AdminSettingRow
      title="Passkey 免密登录"
      data-admin-search-keywords="通行密钥 WebAuthn 指纹 面容"
      :description="passkeyDescription"
      control-width="auto"
      v-bind="changes.rowBinding('passkey')"
    >
      <ZFilterSegment
        v-model="passkeyMode"
        :options="passkeyOptions"
        :responsive="false"
        aria-label="Passkey 免密登录"
      />
      <template v-if="!passkeyEnvironment.available" #sub>
        <ZInfoCard type="warning" size="sm">
          当前环境不支持 Passkey：{{ passkeyEnvironment.message }}
        </ZInfoCard>
      </template>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import ArrowRightOnRectangleIcon from '~icons/heroicons/arrow-right-on-rectangle'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZFilterSegment, { type ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import type { SecurityPageConfig } from '~/types/admin-setting'
import ZCopyButton from '~/components/ZCopyButton.vue'
import { getWebAuthnEnvironmentStatus } from '~/utils/webauthn'
import { SECURITY_SECTION_HUES, useSecurityFieldChanges } from '../security-fields'

const config = defineModel<SecurityPageConfig>('config', { required: true })
const formId = useId()
const changes = useSecurityFieldChanges()
const passkeyEnvironment = getWebAuthnEnvironmentStatus()

const currentOrigin = computed(() => {
  if (typeof window !== 'undefined') {
    return window.location.origin
  }
  return ''
})

const disableShowLogin = computed(() => !!config.value.secureLoginEntry?.trim())

watch(
  () => config.value.secureLoginEntry,
  (val) => {
    if (val?.trim() && config.value.showLogin) {
      config.value.showLogin = false
    }
  }
)

const currentLoginEntry = computed(() => {
  const path = config.value.secureLoginEntry?.trim()
  if (path) {
    return `${currentOrigin.value}/login/${path}`
  }
  return `${currentOrigin.value}/login`
})

type PasskeyMode = 'off' | 'on' | 'auto'

const passkeyMode = computed<PasskeyMode>({
  get: () => {
    if (!config.value.passkeyEnable) return 'off'
    return config.value.passkeyAutoLogin ? 'auto' : 'on'
  },
  set: (mode) => {
    config.value.passkeyEnable = mode !== 'off'
    if (mode !== 'off') config.value.passkeyAutoLogin = mode === 'auto'
  },
})

const passkeyOptions = computed<ZFilterSegmentOption[]>(() => {
  const unavailable = !passkeyEnvironment.available && !config.value.passkeyEnable
  return [
    { label: '关闭', value: 'off' },
    { label: '开启', value: 'on', disabled: unavailable },
    { label: '开启并自动唤起', value: 'auto', disabled: unavailable },
  ]
})

const passkeyDescription = computed(() => {
  if (passkeyMode.value === 'off') return '登录页不提供 Passkey 登录。'
  if (passkeyMode.value === 'on') return '用设备指纹、面容或安全密钥登录。'
  return '用设备指纹、面容或安全密钥登录；打开登录页时直接弹出 Passkey 验证。'
})
</script>
