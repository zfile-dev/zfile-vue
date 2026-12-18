<template>
  <AdminSettingLayout
    :show-save-button="profileLoaded"
    show-reset-button
    :save-loading="saving"
    :save-dirty="dirty"
    save-button-text="保存资料"
    @reset="resetProfile"
    @save="saveProfile"
  >
    <AdminPageHeader title="我的账户" />

    <DefineRedirectOptions
      ><el-tabs v-model="redirectPickerTab" class="admin-redirect-picker-tabs">
        <el-tab-pane label="后台导航" name="admin">
          <div class="max-h-72 overflow-y-auto pr-1">
            <div v-for="group in adminRedirectGroups" :key="group.label" class="py-1">
              <div class="px-2 py-1 text-xs font-medium text-secondary">
                {{ group.label }}
              </div>
              <button
                v-for="item in group.options"
                :key="item.value"
                type="button"
                class="flex w-full items-center justify-between gap-4 rounded-zf-sm px-2 py-2 text-left text-sm hover:bg-zf-hover"
                @click="applyRedirectQuickOption(item.value)"
              >
                <span class="shrink-0 text-primary">{{ item.label }}</span>
                <span class="truncate text-xs text-secondary">{{ item.value }}</span>
              </button>
            </div>
          </div>
        </el-tab-pane>

        <el-tab-pane label="存储源列表" name="storage">
          <div v-if="storageRedirectOptions.length" class="max-h-72 overflow-y-auto pr-1">
            <button
              v-for="item in storageRedirectOptions"
              :key="item.value"
              type="button"
              class="flex w-full items-center justify-between gap-4 rounded-zf-sm px-2 py-2 text-left text-sm hover:bg-zf-hover"
              @click="applyRedirectQuickOption(item.value)"
            >
              <span class="flex min-w-0 items-center gap-2 text-primary">
                <AdminStorageTypeIcon :type="item.type.key" :inactive="item.inactive" />
                <AdminStorageLabel :name="item.label" :inactive="item.inactive" />
              </span>
              <span class="truncate text-xs text-secondary">{{ item.value }}</span>
            </button>
          </div>
          <ZEmptyState v-else illustration="storage" label="暂无存储源" compact />
        </el-tab-pane> </el-tabs
    ></DefineRedirectOptions>
    <div class="space-y-8">
      <section data-admin-search-section>
        <h2 class="mb-4 flex items-center gap-3 text-base font-semibold text-primary">
          <span
            class="zf-hue-tile zf-hue--blue flex h-8 w-8 items-center justify-center rounded-zf-md"
            ><UserCircleIcon class="h-4 w-4" aria-hidden="true" /></span
          >个人信息
        </h2>
        <el-form
          ref="profileFormRef"
          :model="profileForm"
          :rules="profileRules"
          label-position="top"
          :size="globalConfigStore.adminForm.size"
          class="min-w-0"
          @submit.prevent
          @keyup.enter="saveProfile"
        >
          <AdminSettingFieldRow>
            <AdminSettingField label="用户名" label-for="my-account-username">
              <el-input
                id="my-account-username"
                :model-value="profileForm.username"
                readonly
                data-testid="my-account-username"
              />
            </AdminSettingField>
            <AdminSettingField label="昵称" label-for="my-account-nickname">
              <el-form-item prop="nickname" label="" class="mb-0 w-full">
                <el-input
                  id="my-account-nickname"
                  v-model="profileForm.nickname"
                  placeholder="请输入昵称"
                />
              </el-form-item>
            </AdminSettingField>
          </AdminSettingFieldRow>

          <AdminSettingFieldRow>
            <AdminSettingField
              v-if="allowsLogin(fullUserData?.loginPolicy, 'password')"
              label="登录密码"
              label-for="my-account-password"
            >
              <el-form-item prop="password" label="" class="zf-my-account-password mb-0 w-full">
                <el-input
                  id="my-account-password"
                  v-model="profileForm.password"
                  type="password"
                  show-password
                  autocomplete="new-password"
                  placeholder="不输入则不修改密码"
                />
              </el-form-item>
              <PasswordStrengthIndicator
                :password="profileForm.password"
                :min-level="minStrength"
                :min-length="minLength"
                :max-length="ADMIN_PASSWORD_MAX_LENGTH"
              />
            </AdminSettingField>
            <AdminSettingField
              label="登录后跳转地址"
              label-for="my-account-redirect"
              hint="管理员登录后默认进入的页面，留空则进入后台首页。"
            >
              <el-input
                id="my-account-redirect"
                v-model.trim="profileForm.adminLoginRedirect"
                placeholder="/admin/site-setting"
              >
                <template #suffix>
                  <ZStatusBadge v-if="redirectStorageInactive" type="neutral" size="sm"
                    >已停用</ZStatusBadge
                  >
                </template>
                <template #append>
                  <el-button
                    v-if="preferPickerSheet"
                    aria-haspopup="dialog"
                    @click="redirectPickerVisible = true"
                    >选择</el-button
                  >
                  <el-popover
                    v-else
                    v-model:visible="redirectPickerVisible"
                    placement="bottom-end"
                    trigger="click"
                    :width="380"
                    @after-enter="focusRedirectPicker"
                    @after-leave="restoreRedirectFocus"
                  >
                    <template #reference>
                      <el-button ref="redirectTrigger">选择</el-button>
                    </template>
                    <div
                      ref="redirectPanel"
                      tabindex="-1"
                      @keydown.esc.stop.prevent="closeRedirectPicker"
                    >
                      <RedirectOptions />
                    </div>
                  </el-popover>
                </template>
              </el-input>
            </AdminSettingField>
          </AdminSettingFieldRow>
        </el-form>
      </section>

      <ZDrawer
        v-if="preferPickerSheet"
        v-model="redirectPickerVisible"
        title="选择登录后跳转地址"
        variant="sheet"
        append-to-body
        close-on-click-modal
        @closed="restoreRedirectFocus"
      >
        <RedirectOptions />
      </ZDrawer>

      <div class="grid gap-8 lg:grid-cols-2 lg:gap-6">
        <AdminSettingGroup
          ref="twoFactorSectionRef"
          class="lg:grid lg:grid-rows-[auto_1fr]"
          variant="card"
          hue="emerald"
          :icon="ShieldCheckIcon"
          title="双因素认证"
          data-admin-search-keywords="2FA 两步验证 二次验证 MFA TOTP 动态口令"
        >
          <template v-if="siteSetting" #action>
            <ZStatusBadge>全局开关</ZStatusBadge>
            <el-switch
              v-model="siteSetting.twoFactorEnable"
              :loading="securitySaving"
              aria-label="全局启用双因素认证"
              @change="toggleSecuritySetting('twoFactorEnable', $event)"
            />
          </template>
          <div class="p-5 max-sm:p-4">
            <ZEmptyState
              v-if="!siteSetting?.twoFactorEnable"
              illustration="auth"
              label="系统未开启双因素认证"
              compact
            />
            <TwoFAManager v-else :active="true" />
          </div>
        </AdminSettingGroup>

        <AdminSettingGroup
          ref="passkeySectionRef"
          class="lg:grid lg:grid-rows-[auto_1fr]"
          variant="card"
          hue="indigo"
          :icon="KeyIcon"
          title="Passkey"
          data-admin-search-keywords="通行密钥 WebAuthn 指纹 面容"
        >
          <template v-if="siteSetting" #action>
            <ZStatusBadge>全局开关</ZStatusBadge>
            <el-tooltip
              :disabled="!passkeyEnableBlocked"
              :content="passkeyEnvironment.message"
              :trigger="['hover', 'focus', 'click']"
              placement="top"
            >
              <span
                class="inline-flex rounded-zf-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                :tabindex="passkeyEnableBlocked ? 0 : undefined"
                :aria-label="passkeyEnableBlocked ? passkeyEnvironment.message : undefined"
              >
                <el-switch
                  v-model="siteSetting.passkeyEnable"
                  :loading="securitySaving"
                  :disabled="securitySaving || passkeyEnableBlocked"
                  :class="{ 'pointer-events-none': passkeyEnableBlocked }"
                  aria-label="全局启用 Passkey"
                  @change="toggleSecuritySetting('passkeyEnable', $event)"
                />
              </span>
            </el-tooltip>
          </template>
          <div class="p-5 max-sm:p-4">
            <ZEmptyState
              v-if="!siteSetting?.passkeyEnable"
              illustration="auth"
              label="系统未开启 Passkey"
              compact
            />
            <p
              v-else-if="!allowsLogin(fullUserData?.loginPolicy, 'passkey')"
              class="text-sm text-secondary"
            >
              当前登录策略未允许 Passkey。
            </p>
            <PasskeyManager v-else :enabled="!!siteSetting?.passkeyEnable" :active="true" />
          </div>
        </AdminSettingGroup>
      </div>

      <AdminSettingGroup variant="card" hue="violet" :icon="LinkIcon" title="OAuth2 / OIDC 账号">
        <div class="p-5 max-sm:p-4">
          <SsoAccountManager :active="true" :username="profileForm.username" />
        </div>
      </AdminSettingGroup>
    </div>
  </AdminSettingLayout>
</template>

<script setup lang="ts">
import AdminStorageLabel from '~/components/admin/shared/AdminStorageLabel.vue'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import type { StorageSourceAdminItem } from '~/types/admin/storage'
import type { ButtonInstance, FormInstance } from 'element-plus'
import { createReusableTemplate } from '@vueuse/core'
import { preferPickerSheet } from '~/utils/models/window'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import { getUserInfoReq, saveOrUpdateUserReq } from '~/api/admin/admin-user'
import { loadSecurityConfigReq, updateSecuritySettingReq } from '~/api/admin/admin-setting'
import { ConfigRefreshError } from '~/api/admin/config-state'
import { loadStorageListReq } from '~/api/admin/admin-storage'
import {
  buildAdminMenuGroups,
  filterAdminMenuByProAuthorization,
} from '~/composables/admin/layout/admin-menu'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'

import useGlobalConfigStore from '~/stores/global-config'
import usePasswordPolicy from '~/composables/usePasswordPolicy'
import { ADMIN_PASSWORD_MAX_LENGTH, createPasswordStrengthRule } from '~/utils/password-strength'
import { getWebAuthnEnvironmentStatus } from '~/utils/webauthn'

const toast = useToast()
const globalConfigStore = useGlobalConfigStore()
const passkeyEnvironment = getWebAuthnEnvironmentStatus()
const { minStrength, minLength } = usePasswordPolicy()

import TwoFAManager from '~/components/user/TwoFAManager.vue'
import PasskeyManager from '~/components/user/PasskeyManager.vue'
import SsoAccountManager from '~/components/user/SsoAccountManager.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import AdminSettingFieldRow from '~/components/admin/shared/AdminSettingFieldRow.vue'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import PasswordStrengthIndicator from '~/components/common/PasswordStrengthIndicator.vue'

import UserCircleIcon from '~icons/heroicons/user-circle'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import KeyIcon from '~icons/heroicons/key'
import LinkIcon from '~icons/heroicons/link'

import { allowsLogin } from '~/utils/login-policy'
const adminUserId = 1
const profileFormRef = ref<FormInstance | null>(null)
const twoFactorSectionRef = ref(null)
const passkeySectionRef = ref(null)
const profileForm = ref({
  username: '',
  nickname: '',
  password: '',
  adminLoginRedirect: '',
})
const saving = ref(false)
const fullUserData = ref<import('~/types/admin/user').UserDetail | null>(null)
const storageList = ref<StorageSourceAdminItem[]>([])
const redirectPickerVisible = ref(false)
const redirectPickerTab = ref('admin')
const [DefineRedirectOptions, RedirectOptions] = createReusableTemplate()
const redirectPanel = ref<HTMLElement>()
const redirectTrigger = ref<ButtonInstance>()
const focusRedirectPicker = () => {
  if (redirectPickerVisible.value)
    redirectPanel.value
      ?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
      ?.focus({ preventScroll: true })
}
let returnRedirectFocus = false
const closeRedirectPicker = () => {
  returnRedirectFocus = true
  redirectPickerVisible.value = false
}
const restoreRedirectFocus = () => {
  if (returnRedirectFocus) {
    redirectTrigger.value?.ref?.focus({ preventScroll: true })
    document
      .getElementById('my-account-redirect')
      ?.scrollIntoView({ block: 'center', behavior: 'instant' })
  }
  returnRedirectFocus = false
}

const pickProfileDraft = () => ({
  nickname: profileForm.value.nickname,
  password: profileForm.value.password,
  adminLoginRedirect: profileForm.value.adminLoginRedirect,
})

const { dirty, hasSaved: profileLoaded, markSaved, getSaved } = useSnapshotDirty(pickProfileDraft)

const adminRedirectGroups = computed(() => {
  const groups = filterAdminMenuByProAuthorization(buildAdminMenuGroups())
  return groups.map((group) => ({
    label: group.title,
    options: group.items.map((item) => ({
      label: item.name,
      value: item.href,
    })),
  }))
})

const storageRedirectOptions = computed(() => {
  return storageList.value
    .filter((storage) => storage?.key)
    .map((storage) => ({
      label: storage.name || storage.remark || storage.key,
      type: storage.type,
      inactive: storage.enable === false,
      value: `/${storage.key}`,
    }))
})

const redirectStorageInactive = computed(() =>
  storageRedirectOptions.value.some(
    (item) => item.value === profileForm.value.adminLoginRedirect && item.inactive
  )
)

const { configData: siteSetting, saveData: saveSecurityConfig } = useAdminConfigPage(
  loadSecurityConfigReq,
  updateSecuritySettingReq,
  undefined,
  {
    cacheKey: 'admin-config-security',
    successMessage: false,
  }
)
const securitySaving = ref(false)
const passkeyEnableBlocked = computed(
  () => !siteSetting.value?.passkeyEnable && !passkeyEnvironment.available
)

const profileRules = {
  password: [
    createPasswordStrengthRule(
      () => minStrength.value,
      () => minLength.value,
      ADMIN_PASSWORD_MAX_LENGTH
    ),
  ],
}

const toggleSecuritySetting = async (
  field: 'twoFactorEnable' | 'passkeyEnable',
  value: string | number | boolean
) => {
  if (!siteSetting.value) {
    return
  }
  const nextValue = Boolean(value)

  if (field === 'passkeyEnable' && value && !passkeyEnvironment.available) {
    siteSetting.value[field] = false
    toast.warning(passkeyEnvironment.message)
    return
  }

  const currentValue = siteSetting.value[field]
  const previousValue = currentValue === nextValue ? !nextValue : currentValue
  siteSetting.value[field] = nextValue
  securitySaving.value = true

  try {
    await saveSecurityConfig({ [field]: nextValue })
    toast.success(nextValue ? '已开启' : '已关闭')
  } catch (error) {
    if (!(error instanceof ConfigRefreshError)) siteSetting.value[field] = previousValue
  } finally {
    securitySaving.value = false
  }
}

onMounted(() => {
  getUserInfoReq(adminUserId).then((res) => {
    fullUserData.value = res.data
    profileForm.value.username = res.data.username
    profileForm.value.nickname = res.data.nickname || ''
    profileForm.value.adminLoginRedirect = res.data.adminLoginRedirect || ''
    markSaved()
  })

  loadStorageListReq({}).then((res) => {
    storageList.value = res.data || []
  })
})

const applyRedirectQuickOption = (value: string) => {
  if (!value) {
    return
  }
  profileForm.value.adminLoginRedirect = value
  closeRedirectPicker()
}

const resetProfile = () => {
  const saved = getSaved()
  if (!saved) return
  Object.assign(profileForm.value, saved)
  profileFormRef.value?.clearValidate()
  toast.info('已恢复为保存前状态')
}

const saveProfile = async () => {
  if (!profileFormRef.value || saving.value) {
    return
  }

  const valid = await profileFormRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }

  saving.value = true
  return saveOrUpdateUserReq({
    ...fullUserData.value,
    nickname: profileForm.value.nickname,
    loginPolicy: undefined,
    password: allowsLogin(fullUserData.value?.loginPolicy, 'password')
      ? profileForm.value.password
      : '',
    adminLoginRedirect: profileForm.value.adminLoginRedirect,
  })
    .then(() => {
      profileForm.value.password = ''
      markSaved()
      toast.success('保存成功')
    })
    .finally(() => {
      saving.value = false
    })
}

useUnsavedChangesGuard(dirty, { saving: saving, save: () => saveProfile() })
</script>

<style scoped>
.zf-my-account-password :deep(.el-form-item__error) {
  @apply static pt-1;
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 我的账户
</route>
