<template>
  <AdminSettingGroup
    id="mail-account-uses"
    title="账号邮件用途"
    variant="card"
    :icon="UserCircleIcon"
    :hue="MAIL_SECTION_HUES['mail-account-uses']"
    :changed-count="changes.sectionChanged('mail-account-uses')"
  >
    <AdminSettingRow
      id="mail-email-login"
      title="邮箱验证码登录"
      :label-for="loginId"
      control-width="auto"
      v-bind="changes.rowBinding('emailLogin')"
    >
      <el-switch
        :id="loginId"
        v-model="config.emailLoginEnabled"
        :disabled="!config.configured && !config.emailLoginEnabled"
        aria-label="邮箱验证码登录"
      />
    </AdminSettingRow>
    <AdminSettingRow
      title="邮箱找回密码"
      :label-for="resetId"
      control-width="auto"
      v-bind="changes.rowBinding('passwordReset')"
    >
      <el-switch
        :id="resetId"
        v-model="config.passwordResetEnabled"
        :disabled="!config.configured && !config.passwordResetEnabled"
        aria-label="邮箱找回密码"
      />
    </AdminSettingRow>
    <AdminSettingRow
      title="注册邮箱验证"
      :label-for="registrationOpen ? registrationId : undefined"
      :block="!registrationOpen"
      control-width="auto"
      v-bind="changes.rowBinding('registrationEmail')"
    >
      <template #action>
        <router-link
          :to="{
            path: '/admin/registration',
            hash: registrationOpen ? '#registration-email-verification' : '#registration-enabled',
          }"
          :aria-label="registrationLinkLabel"
          :title="registrationLinkLabel"
          :class="
            registrationOpen
              ? 'zf-icon-btn zf-icon-btn--sm'
              : 'link inline-flex items-center gap-1 text-sm font-medium'
          "
        >
          <span v-if="config.registrationEnabled === false">未启用注册</span>
          <i-heroicons-arrow-top-right-on-square class="h-4 w-4" aria-hidden="true" />
        </router-link>
      </template>
      <template v-if="registrationOpen" #default>
        <el-switch
          :id="registrationId"
          v-model="config.registrationEmailVerificationEnabled"
          :disabled="!config.configured && !config.registrationEmailVerificationEnabled"
          aria-label="注册邮箱验证"
        />
      </template>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { useAdminSettingAnchor } from '~/composables/admin/useAdminLocate'
import { useId } from 'vue'
import UserCircleIcon from '~icons/heroicons/user-circle'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import type { MailConfigVO } from '~/api/admin/admin-mail'
import { MAIL_SECTION_HUES, useMailFieldChanges } from '../mail-fields'

const config = defineModel<MailConfigVO>('config', { required: true })
const changes = useMailFieldChanges()
const loginId = useId()
const resetId = useId()
const registrationId = useId()
const registrationOpen = computed(() => config.value.registrationEnabled === true)
const registrationLinkLabel = computed(() =>
  registrationOpen.value
    ? '前往注册设置中的邮箱验证码'
    : config.value.registrationEnabled === false
      ? '未启用注册，前往开放注册功能'
      : '前往注册设置'
)

useAdminSettingAnchor('mail-email-login')
</script>
