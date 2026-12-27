<template>
  <section class="border-t border-zf-edge pt-6" data-admin-search-section>
    <h2 class="flex items-center gap-3 text-base font-semibold text-primary">
      <span
        class="zf-hue-tile zf-hue--emerald flex h-8 w-8 items-center justify-center rounded-zf-md"
        ><i-heroicons-shield-check class="h-4 w-4" aria-hidden="true"
      /></span>
      登录安全
    </h2>
    <el-button v-if="configError" text @click="retryLoad">登录安全设置加载失败，重试</el-button>
    <el-skeleton v-else-if="!siteSetting" class="py-4" :rows="3" animated />
    <div v-else class="divide-y divide-zf-edge">
      <AccountSecurityRow
        v-if="!siteSetting.twoFactorEnable"
        title="双因素认证"
        configure="/admin/security-setting#security-two-factor"
        description="在安全设置中启用后，可绑定验证器。"
      >
        <template #icon><i-heroicons-device-phone-mobile class="h-5 w-5" /></template>
      </AccountSecurityRow>
      <TwoFAManager
        v-else
        active
        data-admin-search-keywords="2FA 两步验证 二次验证 MFA TOTP 动态口令"
      >
        <template
          #summary="{
            status,
            setup,
            toggle,
            remove,
            setupLoading,
            actionLoading,
            loading,
            error,
            retry,
          }"
        >
          <AccountSecurityRow
            title="双因素认证"
            :loading="loading"
            :error="error"
            :status="status.enabled ? '已启用' : status.configured ? '已停用' : '未绑定'"
            :active="status.enabled"
            :description="
              status.enabled
                ? '密码登录时需输入验证器动态码。'
                : status.configured
                  ? '验证器已绑定，可随时重新启用。'
                  : '绑定验证器，为密码登录增加一步验证。'
            "
          >
            <template #icon><i-heroicons-device-phone-mobile class="h-5 w-5" /></template>
            <el-button v-if="error" @click="retry">重试</el-button>
            <template v-else-if="!loading">
              <template v-if="status.configured">
                <el-button
                  :type="status.enabled ? 'default' : 'primary'"
                  :plain="!status.enabled && isDark"
                  :icon="status.enabled ? PauseCircleIcon : PlayCircleIcon"
                  :loading="actionLoading === 'toggle'"
                  :disabled="!!actionLoading"
                  @click="toggle(!status.enabled)"
                  >{{ status.enabled ? '暂时停用' : '重新启用' }}</el-button
                >
                <el-button
                  type="danger"
                  size="small"
                  text
                  :icon="TrashIcon"
                  aria-label="删除验证器绑定"
                  :loading="actionLoading === 'delete'"
                  :disabled="!!actionLoading"
                  @click="remove"
                  >删除</el-button
                >
              </template>
              <el-button
                v-else
                type="primary"
                :plain="isDark"
                :loading="setupLoading"
                @click="setup"
                >绑定验证器</el-button
              >
            </template>
          </AccountSecurityRow>
        </template>
      </TwoFAManager>
      <AccountSecurityRow
        v-if="!siteSetting.passkeyEnable || !allowsLogin(user.loginPolicy, 'passkey')"
        title="Passkey"
        :configure="
          !siteSetting.passkeyEnable ? '/admin/security-setting#security-passkey' : undefined
        "
        status="策略受限"
        :description="
          !siteSetting.passkeyEnable
            ? '在安全设置中启用后，可添加 Passkey。'
            : '当前登录策略未允许 Passkey。'
        "
      >
        <template #icon><i-heroicons-finger-print class="h-5 w-5" /></template>
      </AccountSecurityRow>
      <PasskeyManager
        v-else
        active
        enabled
        data-admin-search-keywords="通行密钥 WebAuthn 指纹 面容"
        @availability="hasPasskey = $event"
      >
        <template #summary="{ devices, add, registering, available, hint, loading, error, retry }">
          <AccountSecurityRow
            title="Passkey"
            :loading="loading"
            :error="error"
            :status="devices.length ? '已添加 ' + devices.length + ' 个' : '未添加'"
            :active="devices.length > 0"
            :description="available ? '使用指纹、面容或设备 PIN 码免密登录。' : hint"
          >
            <template #icon><i-heroicons-finger-print class="h-5 w-5" /></template>
            <el-button v-if="error" @click="retry">重试</el-button>
            <el-button
              v-else-if="!loading && available"
              type="primary"
              :plain="isDark"
              :icon="PlusIcon"
              :loading="registering"
              @click="add"
              >添加 Passkey</el-button
            >
          </AccountSecurityRow>
        </template>
      </PasskeyManager>
      <AccountEmailRow
        :entry="siteSetting.secureLoginEntry?.trim() ?? ''"
        :ldap-managed="user.ldapManaged"
        :allowed="allowsLogin(user.loginPolicy, 'email')"
      />
    </div>
  </section>

  <section
    class="border-y border-zf-edge pt-6"
    data-admin-search-section
    data-admin-search-keywords="OAuth2 OIDC 外部账号"
  >
    <h2 class="flex items-center gap-3 text-base font-semibold text-primary">
      <span
        class="zf-hue-tile zf-hue--violet flex h-8 w-8 items-center justify-center rounded-zf-md"
        ><i-heroicons-link class="h-4 w-4" aria-hidden="true"
      /></span>
      OAuth2 / OIDC 账号
    </h2>
    <SsoAccountManager active :username="user.username" :has-passkey="hasPasskey">
      <template
        #summary="{
          bindings,
          providers,
          hasProviders,
          canVerify,
          label,
          bind,
          unbind,
          busy,
          loading,
          error,
          retry,
        }"
      >
        <el-skeleton v-if="loading" :rows="2" class="py-4" animated />
        <el-button v-else-if="error" text @click="retry">外部账号加载失败，重试</el-button>
        <div v-else class="divide-y divide-zf-edge">
          <AccountSecurityRow
            v-for="item in bindings"
            :key="item.id"
            :title="item.providerName"
            :active="item.providerEnabled"
            :status="item.providerEnabled ? '已绑定' : '服务商已停用'"
            :description="
              label(item) +
              ' · 绑定于 ' +
              formatRelativeDay(item.createdAt) +
              (item.lastLoginAt ? ' · 最近使用 ' + formatRelativeDay(item.lastLoginAt) : '')
            "
          >
            <template #icon>
              <ImageSourceIcon
                v-if="item.providerIcon"
                :icon="item.providerIcon"
                :size="20"
                :click-preview="false"
              />
              <i-heroicons-link v-else class="h-5 w-5" />
            </template>
            <el-button
              v-if="canVerify"
              link
              type="danger"
              :disabled="busy"
              :aria-label="'解绑 ' + item.providerName"
              @click="unbind(item)"
              >解绑</el-button
            >
          </AccountSecurityRow>
          <AccountSecurityRow
            v-for="provider in providers"
            :key="provider.provider"
            :title="provider.name"
            compact
          >
            <template #icon>
              <ImageSourceIcon
                v-if="provider.icon"
                :icon="provider.icon"
                :size="20"
                :click-preview="false"
              />
              <i-heroicons-link v-else class="h-5 w-5" />
            </template>
            <el-button
              :disabled="busy"
              link
              type="primary"
              :aria-label="'绑定 ' + provider.name"
              @click="bind(provider)"
              >绑定</el-button
            >
          </AccountSecurityRow>
          <p v-if="!hasProviders && !bindings.length" class="py-4 text-sm text-secondary">
            站点暂无可用的 OAuth2 / OIDC 服务商。
          </p>
          <p v-else-if="!canVerify" class="py-4 text-sm text-secondary">
            绑定或解绑外部账号需要使用密码或 Passkey 验证身份。
          </p>
          <p v-else-if="!providers.length && !bindings.length" class="py-4 text-sm text-secondary">
            当前登录策略未允许可用的服务商。
          </p>
        </div>
      </template>
    </SsoAccountManager>
  </section>
</template>

<script setup lang="ts">
import type { UserDetail } from '~/types/admin/user'
import { loadSecurityConfigReq } from '~/api/admin/admin-setting'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import useDarks from '~/composables/useDarks'
import TwoFAManager from '~/components/user/TwoFAManager.vue'
import PasskeyManager from '~/components/user/PasskeyManager.vue'
import SsoAccountManager from '~/components/user/SsoAccountManager.vue'
import { allowsLogin } from '~/utils/login-policy'
import PauseCircleIcon from '~icons/heroicons/pause-circle'
import PlayCircleIcon from '~icons/heroicons/play-circle'
import PlusIcon from '~icons/heroicons/plus'
import TrashIcon from '~icons/heroicons/trash'
import { formatRelativeDay } from '~/utils'
import AccountSecurityRow from './AccountSecurityRow.vue'
import AccountEmailRow from './AccountEmailRow.vue'

defineProps<{ user: UserDetail }>()
const { isDark } = useDarks()
const hasPasskey = ref(false)
const {
  configData: siteSetting,
  configError,
  retryLoad,
} = useAdminConfigPage(loadSecurityConfigReq)
</script>
