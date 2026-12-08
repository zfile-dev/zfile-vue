<template>
  <AdminSettingGroup
    id="mail-smtp"
    variant="card"
    :hue="MAIL_SECTION_HUES['mail-smtp']"
    :icon="EnvelopeIcon"
    title="SMTP 发信服务"
    :changed-count="changes.sectionChanged('mail-smtp')"
  >
    <template v-if="showUnconfigured" #action>
      <ZStatusBadge type="warning" dot data-testid="admin-mail-status">未配置</ZStatusBadge>
    </template>
    <div class="zf-admin-setting-pad">
      <AdminSettingFieldRow>
        <AdminSettingField
          label="SMTP 服务器"
          :label-for="config.host?.trim() && !config.port ? `${formId}-port` : `${formId}-host`"
          required
          v-bind="changes.rowBinding('smtpServer')"
        >
          <template #action>
            <el-dropdown trigger="click" placement="bottom-end" @command="applyPreset">
              <el-button size="small" data-testid="admin-mail-provider-presets">
                快速填入
                <i-heroicons-chevron-down
                  class="ml-1 h-3.5 w-3.5 text-placeholder"
                  aria-hidden="true"
                />
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="preset in PROVIDER_PRESETS"
                    :key="preset.label"
                    :command="preset"
                    :data-testid="`admin-mail-provider-${preset.key}`"
                  >
                    <img :src="preset.icon" alt="" class="mr-2 h-4 w-4 object-contain" />
                    <span class="min-w-[5.5rem]">{{ preset.label }}</span>
                    <i-heroicons-check
                      v-if="isCurrentPreset(preset)"
                      class="ml-3 h-3.5 w-3.5 text-zp"
                      role="img"
                      aria-label="当前"
                    />
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <div class="grid w-full grid-cols-[minmax(0,1fr)_7rem] gap-2">
            <div
              class="min-w-0"
              :class="{ 'zf-admin-setting-row__field--invalid': smtpInvalid === 'host' }"
            >
              <el-input
                :id="`${formId}-host`"
                v-model.trim="config.host"
                placeholder="smtp.example.com"
                aria-label="SMTP 主机"
                clearable
              />
            </div>
            <div
              class="min-w-0"
              :class="{ 'zf-admin-setting-row__field--invalid': smtpInvalid === 'port' }"
            >
              <el-input-number
                :id="`${formId}-port`"
                v-model="config.port"
                :min="1"
                :max="65535"
                :controls="false"
                placeholder="端口"
                align="left"
                class="!w-full"
                aria-label="SMTP 端口"
              />
            </div>
          </div>
        </AdminSettingField>

        <AdminSettingField
          label="加密方式"
          hint="STARTTLS 用 587，SSL/TLS 用 465。"
          v-bind="changes.rowBinding('securityMode')"
        >
          <div class="flex">
            <ZFilterSegment
              :model-value="config.securityMode"
              :options="securityOptions"
              :responsive="false"
              aria-label="加密方式"
              @change="config.securityMode = $event as MailConfigVO['securityMode']"
            />
          </div>
        </AdminSettingField>

        <div v-if="config.port === 25 || securityWarning" class="col-span-full">
          <ZInfoCard v-if="config.port === 25" type="danger" size="sm">
            多数云厂商默认封禁 25 端口出站，建议改用 465 或 587。
          </ZInfoCard>
          <ZInfoCard v-else type="warning" size="sm">{{ securityWarning }}</ZInfoCard>
        </div>

        <AdminSettingField
          label="用户名"
          :label-for="`${formId}-username`"
          v-bind="changes.rowBinding('username')"
        >
          <el-input
            :id="`${formId}-username`"
            v-model.trim="config.username"
            placeholder="user@example.com"
            autocomplete="off"
            clearable
          />
        </AdminSettingField>

        <AdminSettingField
          label="密码 / 授权码"
          :label-for="`${formId}-password`"
          hint="多数服务商需要填写授权码，而不是登录密码。"
          v-bind="changes.rowBinding('password')"
        >
          <el-input
            :id="`${formId}-password`"
            v-model="config.password"
            type="password"
            show-password
            autocomplete="new-password"
            :placeholder="config.passwordConfigured ? '已保存，留空不修改' : '请输入'"
          />
        </AdminSettingField>

        <AdminSettingField
          label="发信邮箱"
          :label-for="`${formId}-from`"
          required
          hint="收件人看到的发件地址。"
          v-bind="changes.rowBinding('fromAddress')"
        >
          <el-input
            :id="`${formId}-from`"
            v-model.trim="config.fromAddress"
            placeholder="noreply@example.com"
            clearable
          />
        </AdminSettingField>

        <AdminSettingField
          label="发信人名称"
          :label-for="`${formId}-from-name`"
          hint="收件人看到的发件人名称。"
          v-bind="changes.rowBinding('fromName')"
        >
          <el-input
            :id="`${formId}-from-name`"
            v-model.trim="config.fromName"
            placeholder="例如 ZFile"
            clearable
          />
        </AdminSettingField>

        <AdminSettingField
          label="连接超时"
          :label-for="`${formId}-timeout`"
          v-bind="changes.rowBinding('timeout')"
        >
          <el-input-number
            :id="`${formId}-timeout`"
            v-model="config.connectionTimeoutMs"
            :min="1000"
            :step="1000"
            :controls="false"
            align="left"
            class="!w-full max-w-[12rem]"
            aria-label="连接超时（毫秒）"
          >
            <template #suffix>毫秒</template>
          </el-input-number>
        </AdminSettingField>

        <div class="zf-smtp-test">
          <div class="flex flex-wrap items-center gap-2" data-testid="admin-mail-test">
            <el-button :loading="testingConnection" @click="emit('testConnection')">
              测试连通性
            </el-button>
            <MailTestSendPopover
              trigger-text="发送测试邮件"
              :template-label="templateLabel"
              :default-recipient="config.fromAddress"
              :send="sendTest"
            />
          </div>
          <p class="mt-1.5 text-xs leading-5 text-secondary">用当前填写的配置测试，无需先保存。</p>
          <p
            v-if="connectionResult"
            class="mt-2 flex items-start gap-1.5 text-xs leading-5"
            :class="connectionResult.ok ? 'text-success' : 'text-danger'"
            role="status"
            aria-live="polite"
          >
            <span
              class="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-current"
              aria-hidden="true"
            ></span>
            <span class="min-w-0 break-words">{{ connectionResult.message }}</span>
          </p>
        </div>
      </AdminSettingFieldRow>
    </div>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import QqIcon from '~/assets/image/mail-provider/qq.png'
import NeteaseIcon from '~/assets/image/mail-provider/163.png'
import GmailIcon from '~/assets/image/mail-provider/gmail.png'
import OutlookIcon from '~/assets/image/mail-provider/outlook.svg?url'
import AliyunIcon from '~/assets/icons/storage-aliyun.svg?url'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import AdminSettingFieldRow from '~/components/admin/shared/AdminSettingFieldRow.vue'
import ZFilterSegment, { type ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import MailTestSendPopover from './MailTestSendPopover.vue'
import EnvelopeIcon from '~icons/heroicons/envelope'
import { MAIL_SECTION_HUES, useMailFieldChanges } from '../mail-fields'
import type { MailConfigVO } from '~/api/admin/admin-mail'

interface ProviderPreset {
  key: string
  label: string
  icon: string
  host: string
  port: number
  securityMode: MailConfigVO['securityMode']
}

export interface MailConnectionResult {
  ok: boolean
  message: string
}

const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    key: 'qq',
    label: 'QQ 邮箱',
    icon: QqIcon,
    host: 'smtp.qq.com',
    port: 465,
    securityMode: 'SSL_TLS',
  },
  {
    key: '163',
    label: '163',
    icon: NeteaseIcon,
    host: 'smtp.163.com',
    port: 465,
    securityMode: 'SSL_TLS',
  },
  {
    key: 'gmail',
    label: 'Gmail',
    icon: GmailIcon,
    host: 'smtp.gmail.com',
    port: 465,
    securityMode: 'SSL_TLS',
  },
  {
    key: 'outlook',
    label: 'Outlook',
    icon: OutlookIcon,
    host: 'smtp-mail.outlook.com',
    port: 587,
    securityMode: 'STARTTLS',
  },
  {
    key: 'aliyun',
    label: '阿里企业邮',
    icon: AliyunIcon,
    host: 'smtp.qiye.aliyun.com',
    port: 465,
    securityMode: 'SSL_TLS',
  },
]

const SECURITY_LABELS: Record<MailConfigVO['securityMode'], string> = {
  STARTTLS: 'STARTTLS',
  SSL_TLS: 'SSL/TLS',
  NONE: '不加密',
}

const securityOptions: ZFilterSegmentOption[] = (
  Object.keys(SECURITY_LABELS) as MailConfigVO['securityMode'][]
).map((mode) => ({ label: SECURITY_LABELS[mode], value: mode }))

const config = defineModel<MailConfigVO>('config', { required: true })
const changes = useMailFieldChanges()
const smtpInvalid = computed(() => {
  if (!changes.errorOf('smtpServer')) return null
  return config.value.host?.trim() ? 'port' : 'host'
})
const formId = useId()

defineProps<{
  showUnconfigured: boolean
  testingConnection: boolean
  connectionResult: MailConnectionResult | null
  templateLabel: string
  sendTest: (recipient: string) => Promise<void>
}>()

const emit = defineEmits<{
  testConnection: []
}>()

const isCurrentPreset = (preset: ProviderPreset) =>
  config.value.host === preset.host &&
  config.value.port === preset.port &&
  config.value.securityMode === preset.securityMode

const applyPreset = (preset: ProviderPreset) => {
  config.value.host = preset.host
  config.value.port = preset.port
  config.value.securityMode = preset.securityMode
}

const securityWarning = computed(() => {
  const expectedModes: Partial<Record<number, MailConfigVO['securityMode']>> = {
    465: 'SSL_TLS',
    587: 'STARTTLS',
  }
  const expectedMode = expectedModes[config.value.port]
  if (!expectedMode || expectedMode === config.value.securityMode) return ''
  return `端口 ${config.value.port} 通常使用 ${SECURITY_LABELS[expectedMode]}，请确认服务商支持当前选择。`
})
</script>

<style scoped>
.zf-smtp-test {
  @apply col-span-full mt-1 border-t border-border-light pt-4;
}
</style>
