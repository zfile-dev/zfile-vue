<template>
  <AdminSettingGroup
    id="security-setting-defense"
    variant="card"
    :hue="SECURITY_SECTION_HUES['security-setting-defense']"
    :icon="ShieldCheckIcon"
    title="登录防护"
    data-admin-search-keywords="防暴力破解"
    :changed-count="changes.sectionChanged('security-setting-defense')"
  >
    <AdminSettingRow
      id="security-two-factor"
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

    <AdminSettingRow title="图形验证码" block v-bind="changes.rowBinding('captcha')">
      <AdminRadioCardGroup
        v-model="config.loginCaptchaMode"
        :options="captchaOptions"
        label="图形验证码"
        test-id-prefix="admin-login-captcha"
        class="grid-cols-1 gap-2.5 sm:grid-cols-3"
      >
        <template #default="{ option, selected }">
          <span
            v-if="option.value === 'afterFailures' && selected"
            class="zf-security-sentence text-xs text-regular"
          >
            输错
            <el-input-number
              v-model="config.loginCaptchaFailThreshold"
              v-bind="SECURITY_NUMBERS.loginCaptchaFailThreshold.bounds"
              :controls="false"
              align="left"
              size="small"
              class="zf-security-sentence__num"
              aria-label="输错几次后显示验证码"
            >
              <template #suffix>次</template>
            </el-input-number>
            后显示，
            <el-input-number
              v-model="config.loginCaptchaResetWindowMinutes"
              v-bind="SECURITY_NUMBERS.loginCaptchaResetWindowMinutes.bounds"
              :controls="false"
              align="left"
              size="small"
              class="zf-security-sentence__num"
              aria-label="多少分钟没输错后恢复"
            >
              <template #suffix>分钟</template>
            </el-input-number>
            后恢复
          </span>
        </template>
      </AdminRadioCardGroup>
    </AdminSettingRow>

    <AdminSettingRow
      title="Cloudflare Turnstile"
      description="在登录页加一道 Cloudflare 人机验证。"
      :label-for="`${formId}-turnstile`"
      control-width="auto"
      v-bind="changes.rowBinding('turnstile')"
    >
      <el-switch
        :id="`${formId}-turnstile`"
        v-model="config.loginTurnstileEnable"
        aria-label="Cloudflare Turnstile"
      />
    </AdminSettingRow>

    <template v-if="config.loginTurnstileEnable">
      <AdminSettingRow
        child
        title="Site Key"
        class="zf-admin-turnstile-row"
        :label-for="`${formId}-site-key`"
        required
        control-width="lg"
        v-bind="changes.rowBinding('turnstileSiteKey')"
      >
        <el-input
          :id="`${formId}-site-key`"
          v-model.trim="config.loginTurnstileSiteKey"
          placeholder="Cloudflare Turnstile Site Key"
          clearable
        />
      </AdminSettingRow>
      <AdminSettingRow
        child
        title="Secret Key"
        class="zf-admin-turnstile-row"
        :label-for="`${formId}-secret-key`"
        required
        control-width="lg"
        v-bind="changes.rowBinding('turnstileSecret')"
      >
        <template v-if="config.loginTurnstileSecretConfigured" #action>
          <el-checkbox v-model="config.clearLoginTurnstileSecretKey" size="small" class="!h-5">
            清空已保存的密钥
          </el-checkbox>
        </template>
        <el-input
          :id="`${formId}-secret-key`"
          v-model.trim="config.loginTurnstileSecretKey"
          type="password"
          show-password
          :disabled="config.clearLoginTurnstileSecretKey"
          :placeholder="
            config.loginTurnstileSecretConfigured
              ? '已保存，留空表示不修改'
              : 'Cloudflare Turnstile Secret Key'
          "
        />
      </AdminSettingRow>
      <AdminSettingRow
        v-if="isTurnstileVerificationRequired"
        child
        title="配置验证"
        class="zf-admin-turnstile-row"
        description="配置有变动，保存前需完成一次验证。"
        required
        control-width="lg"
        :error="changes.errorOf('turnstileVerify')"
      >
        <div class="flex w-full flex-col items-end gap-1 max-sm:items-start">
          <div v-if="turnstileError" class="text-sm text-danger" role="alert">
            {{ turnstileError }}
            <el-button link type="primary" @click="retryTurnstile">重试</el-button>
          </div>
          <div ref="turnstileContainerRef" class="min-h-16 w-full min-w-0" />
          <div v-if="turnstileLoading" class="text-sm text-secondary">正在加载 Turnstile…</div>
        </div>
      </AdminSettingRow>
    </template>

    <AdminSettingRow
      title="登录失败锁定"
      :label-for="`${formId}-lock`"
      control-width="auto"
      v-bind="changes.rowBinding('ipLock')"
    >
      <template #description>
        同一 IP 输错次数达到阈值后临时锁定。
        <span v-if="config.loginIpLockEnabled" class="mt-1 block">
          当前识别到的 IP
          <code class="rounded-zf-sm bg-zf-tile px-1.5 font-mono text-primary">{{
            clientIp || '检测中…'
          }}</code>
          · 使用反向代理或 CDN 时，请先<router-link
            to="/admin/access-setting"
            class="text-zp hover:underline"
            >配置真实 IP 识别</router-link
          >，否则可能误锁代理节点。
        </span>
      </template>
      <span v-if="config.loginIpLockEnabled" class="zf-security-sentence text-sm text-regular">
        同一 IP 在
        <el-input-number
          v-model="config.loginIpFailWindowMinutes"
          v-bind="SECURITY_NUMBERS.loginIpFailWindowMinutes.bounds"
          :controls="false"
          align="left"
          size="small"
          class="zf-security-sentence__num"
          aria-label="统计时间（分钟）"
        >
          <template #suffix>分钟</template>
        </el-input-number>
        内输错
        <el-input-number
          v-model="config.loginIpFailThreshold"
          v-bind="SECURITY_NUMBERS.loginIpFailThreshold.bounds"
          :controls="false"
          align="left"
          size="small"
          class="zf-security-sentence__num"
          aria-label="失败次数"
        >
          <template #suffix>次</template>
        </el-input-number>
        ，锁定
        <el-input-number
          v-model="config.loginIpLockMinutes"
          v-bind="SECURITY_NUMBERS.loginIpLockMinutes.bounds"
          :controls="false"
          align="left"
          size="small"
          class="zf-security-sentence__num"
          aria-label="锁定时长（分钟）"
        >
          <template #suffix>分钟</template>
        </el-input-number>
      </span>
      <el-switch
        :id="`${formId}-lock`"
        v-model="config.loginIpLockEnabled"
        aria-label="登录失败锁定"
      />
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { useAdminSettingAnchor } from '~/composables/admin/useAdminLocate'
import { useId } from 'vue'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import AdminRadioCardGroup from '~/components/admin/shared/AdminRadioCardGroup.vue'
import {
  SECURITY_SECTION_HUES,
  SECURITY_NUMBERS,
  useSecurityFieldChanges,
} from '../security-fields'
import useSettingsTurnstile from '~/composables/admin/useSettingsTurnstile'
import type { SecurityPageConfig, SecurityConfigVO } from '~/types/admin-setting'

const props = defineProps<{
  savedConfig: SecurityConfigVO | null
  clientIp?: string
}>()

const config = defineModel<SecurityPageConfig>('config', { required: true })
const formId = useId()

const changes = useSecurityFieldChanges()

const captchaOptions = computed(() => [
  { value: 'off', title: '关闭', description: '登录时不显示验证码。' },
  {
    value: 'afterFailures',
    title: '输错后显示',
    description:
      config.value.loginCaptchaMode === 'afterFailures' ? '' : '输错次数达到阈值后才显示。',
  },
  { value: 'always', title: '始终显示', description: '每次登录都要输入验证码。' },
])

const {
  turnstileContainerRef,
  turnstileLoading,
  turnstileError,
  retryTurnstile,
  isTurnstileVerificationRequired,
  verificationToken,
  errors,
  resetTurnstile,
} = useSettingsTurnstile('login_config', () => ({
  enabled: config.value.loginTurnstileEnable,
  site: config.value.loginTurnstileSiteKey,
  secret: config.value.loginTurnstileSecretKey,
  configured: config.value.loginTurnstileSecretConfigured,
  clear: config.value.clearLoginTurnstileSecretKey,
  savedEnabled: props.savedConfig?.loginTurnstileEnable,
  savedSite: props.savedConfig?.loginTurnstileSiteKey,
}))

defineExpose({ verificationToken, errors, resetTurnstile })

useAdminSettingAnchor('security-two-factor')
</script>

<style scoped>
@container (width < 36rem) {
  .zf-admin-turnstile-row :deep(.zf-admin-setting-row__text),
  .zf-admin-turnstile-row :deep(.zf-admin-setting-row__side) {
    grid-column: 1 / -1;
  }
}

.zf-security-sentence {
  @apply flex flex-wrap items-center justify-end gap-x-1.5 gap-y-1.5 leading-6 max-sm:justify-start;
}

.zf-security-sentence__num {
  @apply !w-[5.5rem];
}

.zf-admin-radio-card-group .zf-security-sentence {
  @apply justify-start gap-x-1 leading-7;
}

.zf-admin-radio-card-group .zf-security-sentence__num {
  @apply !w-[5.5rem];
}
</style>
