<template>
  <AdminSettingGroup
    id="security-setting-login"
    variant="card"
    :hue="SECURITY_SECTION_HUES['security-setting-login']"
    :icon="ArrowRightOnRectangleIcon"
    title="登录方式"
    class="scroll-mt-16"
    :changed-count="changes.sectionChanged('security-setting-login')"
  >
    <AdminSettingRow
      title="密码登录"
      description="使用用户名或邮箱和本地密码登录。"
      :label-for="`${formId}-password-login`"
      control-width="auto"
      v-bind="changes.rowBinding('passwordLogin')"
    >
      <template #title
        ><span class="zf-login-method"><i-heroicons-key />密码登录</span></template
      >
      <span class="mr-3 text-xs text-secondary">{{
        config.passwordLoginEnable ? '已开启' : '已关闭'
      }}</span>
      <el-switch
        :id="`${formId}-password-login`"
        v-model="config.passwordLoginEnable"
        aria-label="密码登录"
      />
      <template v-if="!config.passwordLoginEnable" #sub>
        <ZInfoCard type="warning" size="sm"
          >保存后，使用密码登录的用户将退出，找回密码和 WebDAV
          本地密码认证也将停用。请先确认管理员可通过其他方式登录。</ZInfoCard
        >
      </template>
    </AdminSettingRow>

    <AdminSettingRow
      id="security-passkey"
      title="Passkey 免密登录"
      data-admin-search-keywords="通行密钥 WebAuthn 指纹 面容"
      :description="passkeyDescription"
      control-width="auto"
      v-bind="changes.rowBinding('passkey')"
    >
      <template #title
        ><span class="zf-login-method"><i-heroicons-finger-print />Passkey 免密登录</span></template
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
    <AdminSettingRow
      v-for="method in services"
      :key="method.path"
      :title="method.label"
      :description="method.description"
      control-width="auto"
    >
      <template #title
        ><span class="zf-login-method"
          ><component :is="method.icon" />{{ method.label }}</span
        ></template
      >
      <div class="flex items-center gap-4">
        <ZStatusBadge
          v-if="method.enabled != null"
          :type="method.enabled ? 'success' : 'neutral'"
          size="sm"
          dot
          >{{ method.enabled ? '已开启' : '已关闭' }}</ZStatusBadge
        >
        <span v-else class="text-xs text-secondary">{{
          method.enabled === null ? '读取失败' : '读取中…'
        }}</span>
        <router-link
          :to="method.path"
          class="link inline-flex items-center gap-1 text-sm"
          :aria-label="'配置' + method.label"
          >配置<i-heroicons-chevron-right class="h-3.5 w-3.5" aria-hidden="true"
        /></router-link>
      </div>
    </AdminSettingRow>
  </AdminSettingGroup>

  <AdminSettingGroup
    id="security-setting-entry"
    class="scroll-mt-16"
    variant="card"
    :hue="SECURITY_SECTION_HUES['security-setting-entry']"
    :icon="LinkIcon"
    title="登录入口"
    :changed-count="changes.sectionChanged('security-setting-entry')"
  >
    <AdminSettingRow
      title="专用登录路径"
      description="留空时使用 /login。设置后，用户需通过专用地址访问登录页。"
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
          <span class="shrink-0">{{
            changes.rowBinding('loginEntry').modified ? '保存后生效' : '当前地址'
          }}</span>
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
        disableShowLogin ? '已配置专用登录路径，首页入口自动关闭。' : '关闭后仍可通过上方地址登录。'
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
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { useAdminSettingAnchor } from '~/composables/admin/useAdminLocate'
import { useId } from 'vue'
import LinkIcon from '~icons/heroicons/link'
import EnvelopeIcon from '~icons/heroicons/envelope'
import BuildingOfficeIcon from '~icons/heroicons/building-office'
import ServerStackIcon from '~icons/heroicons/server-stack'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import { getEmailLoginConfigReq } from '~/api/home/user'
import { loginOptionsReq } from '~/api/admin/admin-sso'
import { getExtension } from '~/extensions/registry'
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
const loadLdap = getExtension('ldapLoginEnabled')
const emailEnabled = ref<boolean | null>()
const ldapEnabled = ref<boolean | null>()
const applications = ref<string[] | null>()
const services = computed(() => [
  {
    label: '邮箱验证码登录',
    path: '/admin/mail-setting',
    icon: EnvelopeIcon,
    enabled: emailEnabled.value,
    description: '向已验证的邮箱发送一次性验证码。',
  },
  {
    label: '单点登录（SSO）',
    path: '/admin/sso',
    icon: BuildingOfficeIcon,
    enabled: applications.value == null ? applications.value : applications.value.length > 0,
    description: applications.value?.length
      ? '已启用 ' + applications.value.join('、')
      : '通过企业微信、钉钉或其他身份提供商登录。',
  },
  ...(loadLdap
    ? [
        {
          label: 'LDAP 登录',
          path: '/admin/ldap',
          icon: ServerStackIcon,
          enabled: ldapEnabled.value,
          description: '使用组织目录的账号和密码登录。',
        },
      ]
    : []),
])
onMounted(() => {
  const entry = config.value.secureLoginEntry?.trim() ?? ''
  void getEmailLoginConfigReq(entry)
    .then(({ data }) => {
      emailEnabled.value = data
    })
    .catch(() => {
      emailEnabled.value = null
    })
  void loginOptionsReq()
    .then(({ data }) => {
      applications.value = data.filter((app) => app.enabled).map((app) => app.name)
    })
    .catch(() => {
      applications.value = null
    })
  if (loadLdap)
    void loadLdap(entry)
      .then((enabled) => {
        ldapEnabled.value = enabled
      })
      .catch(() => {
        ldapEnabled.value = null
      })
})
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
  return '打开登录页时自动唤起设备的 Passkey 验证。'
})

useAdminSettingAnchor('security-passkey')
</script>

<style scoped>
.zf-login-method {
  @apply inline-flex items-center gap-2 align-middle;
}
.zf-login-method > svg {
  @apply h-4 w-4 shrink-0 text-secondary;
}
</style>
