<template>
  <ZDialog
    v-model="dialogVisible"
    :form-data="formData"
    append-to-body
    destroy-on-close
    size="lg"
    dialog-class="zf-sso-create-dialog zf-dialog-max-h-90"
    @close="resetDialog"
    @opened="handleOpened"
    @closed="focusReady = false"
  >
    <template #header>
      <ZDialogHeader
        :title="dialogTitle"
        :subtitle="`按下面 ${stepCount} 步完成，创建后可以测试授权`"
      >
        <template #icon>
          <ImageSourceIcon
            v-if="templateIcon"
            :icon="templateIcon"
            :click-preview="false"
            :size="24"
          />
          <KeyIcon v-else class="h-5 w-5" aria-hidden="true" />
        </template>
      </ZDialogHeader>
    </template>

    <el-form
      v-if="selectedProvider"
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-position="top"
      scroll-to-error
      :validate-on-rule-change="false"
      class="zf-dialog-form zf-sso-create-dialog__form"
      @submit.prevent
    >
      <SsoFormStep
        v-if="isCustom"
        :index="1"
        title="选择协议并命名"
        description="服务支持 OpenID Connect 时优先选它，配置更少。"
      >
        <SsoChoiceCards
          :model-value="formData.protocolType === 'OAUTH2' ? 'OAUTH2' : 'OIDC'"
          :options="SSO_PROTOCOL_OPTIONS"
          :columns="2"
          label="认证协议"
          test-id-prefix="sso-create-protocol"
          @update:model-value="handleProtocolChange"
        />
        <div class="mt-5 grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
          <el-form-item label="显示名称" prop="name">
            <el-input ref="nameInputRef" v-model="formData.name" placeholder="如 公司统一登录" />
            <div class="el-form-item-tips">登录页按钮上的文字。</div>
          </el-form-item>
          <el-form-item label="回调标识" prop="provider">
            <el-input v-model="formData.provider" class="font-mono" placeholder="如 company-sso" />
            <div class="el-form-item-tips">小写字母、数字和连字符，会出现在回调地址里。</div>
          </el-form-item>
        </div>
      </SsoFormStep>

      <SsoFormStep
        :index="stepOffset + 1"
        :title="isCustom ? '在身份服务里创建应用' : `在${spacedName(templateName)}创建应用`"
        :description="
          isWework
            ? '把下面的域名设为应用的可信域名，否则授权会被企业微信拒绝。'
            : `创建时把下面的地址填到「${callbackLabel}」。`
        "
      >
        <div v-if="guide" class="mb-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
          <span class="flex min-w-0 items-start gap-1.5 text-regular">
            <span class="shrink-0 text-placeholder">位置</span>
            <span class="min-w-0">{{ guide.where }}</span>
          </span>
          <a
            v-if="guide.link"
            :href="guide.link.url"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex shrink-0 items-center gap-1 text-zp hover:underline"
            data-testid="sso-create-guide-link"
          >
            {{ guide.link.label }}
            <ArrowTopRightOnSquareIcon class="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
        <SsoCallbackBox
          v-if="isWework"
          label="可信域名"
          :value="trustedDomain"
          test-id="sso-create-callback"
        />
        <SsoCallbackBox
          v-else
          label="回调地址"
          :value="callbackUrl"
          :prefix="callbackPrefix"
          suffix="/login/callback"
          :placeholder-segment="formData.provider ? '' : '先填写回调标识'"
          test-id="sso-create-callback"
        />
        <div v-if="isWework" class="mt-2 text-xs leading-5 text-secondary">
          同一页的「企业可信 IP」里还要加入 ZFile 服务器访问企业微信的公网出口 IP。
        </div>
      </SsoFormStep>

      <SsoFormStep
        :index="stepOffset + 2"
        title="填写应用凭据"
        :description="credentialDescription"
      >
        <div class="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
          <template v-if="isWework">
            <el-form-item label="企业 ID（CorpID）" prop="weworkCorpId">
              <el-input
                ref="corpInputRef"
                v-model="formData.weworkCorpId"
                class="font-mono"
                placeholder="ww 开头的 18 位字符"
              />
              <div class="el-form-item-tips">在「我的企业 › 企业信息」页面底部。</div>
            </el-form-item>
            <el-form-item label="应用 AgentId" prop="weworkAgentId">
              <el-input
                v-model="formData.weworkAgentId"
                class="font-mono"
                placeholder="如 1000002"
              />
            </el-form-item>
            <el-form-item label="应用 Secret" prop="weworkCorpSecret" class="sm:col-span-2">
              <el-input
                v-model="formData.weworkCorpSecret"
                type="password"
                show-password
                autocomplete="new-password"
              />
            </el-form-item>
          </template>

          <template v-else>
            <el-form-item
              v-if="requiresServiceAddress"
              :label="serviceAddressLabel"
              prop="serviceAddress"
              class="sm:col-span-2"
            >
              <el-input
                ref="serviceInputRef"
                v-model="formData.serviceAddress"
                class="font-mono"
                :placeholder="serviceAddressPlaceholder"
                @change="applyKnownOidcEndpoints()"
              />
              <div class="el-form-item-tips">创建时会按这个地址填写各个端点。</div>
            </el-form-item>

            <el-form-item
              v-else-if="isCustom && formData.protocolType === 'OIDC'"
              label="Issuer 地址"
              prop="issuer"
              class="sm:col-span-2"
            >
              <el-input
                ref="issuerInputRef"
                v-model="formData.issuer"
                class="font-mono"
                placeholder="https://id.example.com/realms/company"
                @change="applyIssuerDiscoveryUrl()"
              >
                <template #append>
                  <el-button :loading="discovering" @click="discoverOidc()">读取配置</el-button>
                </template>
              </el-input>
              <SsoEndpointSummary
                v-if="discoveryVerified"
                caption="已从 Issuer 读取 OIDC 配置"
                :auth-url="formData.authUrl"
                :token-url="formData.tokenUrl"
                :user-info-url="formData.userInfoUrl"
                :jwks-url="formData.jwksUrl"
              />
              <div v-else class="el-form-item-tips">
                填写后点「读取配置」，自动获取授权、Token、用户信息和 JWKS 地址。
              </div>
            </el-form-item>

            <el-form-item label="Client ID" prop="clientId">
              <el-input
                ref="clientInputRef"
                v-model="formData.clientId"
                class="font-mono"
                autocomplete="off"
              />
            </el-form-item>
            <el-form-item label="Client Secret" prop="clientSecret">
              <el-input
                v-model="formData.clientSecret"
                type="password"
                show-password
                autocomplete="new-password"
              />
              <div v-if="guide?.secretTip" class="el-form-item-tips">{{ guide.secretTip }}</div>
            </el-form-item>

            <template v-if="isCustom && formData.protocolType === 'OAUTH2'">
              <el-form-item label="授权地址" prop="authUrl" class="sm:col-span-2">
                <el-input
                  v-model="formData.authUrl"
                  class="font-mono"
                  placeholder="https://example.com/oauth2/authorize"
                />
              </el-form-item>
              <el-form-item label="Token 地址" prop="tokenUrl" class="sm:col-span-2">
                <el-input
                  v-model="formData.tokenUrl"
                  class="font-mono"
                  placeholder="https://example.com/oauth2/token"
                />
              </el-form-item>
              <el-form-item label="用户信息地址" prop="userInfoUrl" class="sm:col-span-2">
                <el-input
                  v-model="formData.userInfoUrl"
                  class="font-mono"
                  placeholder="https://example.com/api/user"
                />
              </el-form-item>
              <el-form-item label="授权范围 Scope" prop="scope">
                <el-input
                  v-model="formData.scope"
                  class="font-mono"
                  placeholder="如 profile email"
                />
              </el-form-item>
              <el-form-item label="账号唯一 ID 字段" prop="subjectField">
                <el-input v-model="formData.subjectField" class="font-mono" placeholder="如 id" />
                <div class="el-form-item-tips">不确定可以先填 id，创建后用测试结果选择。</div>
              </el-form-item>
            </template>
          </template>
        </div>
      </SsoFormStep>

      <SsoFormStep
        :index="stepOffset + 3"
        title="外部账号未绑定时"
        description="选择外部账号尚未绑定 ZFile 账号时的处理方式。"
      >
        <SsoChoiceCards
          v-model="formData.unboundPolicy"
          :options="SSO_POLICY_OPTIONS"
          label="外部账号未绑定时"
          test-id-prefix="sso-create-policy"
        />
      </SsoFormStep>

      <el-collapse v-model="expandedSections" class="zf-sso-create-dialog__advanced">
        <el-collapse-item name="advanced">
          <template #title>
            <span class="flex min-w-0 flex-col items-start leading-5">
              <span class="text-sm font-semibold text-primary">显示与高级参数</span>
              <span class="text-xs font-normal text-secondary">
                {{
                  isCustom
                    ? '图标、Scope 和端点'
                    : `已按${spacedName(templateName)}默认值填写，一般不用改`
                }}
              </span>
            </span>
          </template>

          <div class="grid grid-cols-1 gap-x-4 gap-y-6 pt-2 sm:grid-cols-2">
            <el-form-item v-if="!isCustom" label="显示名称" prop="name">
              <el-input v-model="formData.name" />
              <div class="el-form-item-tips">登录页按钮上的文字。</div>
            </el-form-item>
            <el-form-item label="登录图标" :class="{ 'sm:col-span-2': isCustom }">
              <div class="flex w-full items-center gap-2">
                <span class="zf-sso-create-dialog__icon-preview">
                  <ImageSourceIcon
                    v-if="formData.icon"
                    :icon="formData.icon"
                    :click-preview="false"
                    :size="20"
                  />
                  <KeyIcon v-else class="h-4 w-4 text-placeholder" aria-hidden="true" />
                </span>
                <el-input
                  v-model="formData.icon"
                  class="min-w-0 flex-1"
                  placeholder="图片 URL、SVG 或 Base64，留空用默认图标"
                />
              </div>
            </el-form-item>
            <el-form-item
              v-if="!isWework && !(isCustom && formData.protocolType === 'OAUTH2')"
              label="授权范围 Scope"
              prop="scope"
            >
              <el-input v-model="formData.scope" class="font-mono" />
            </el-form-item>

            <template v-if="formData.protocolType === 'OIDC'">
              <el-form-item label="OIDC 发现地址" prop="discoveryUrl" class="sm:col-span-2">
                <el-input
                  v-model="formData.discoveryUrl"
                  class="font-mono"
                  placeholder="https://id.example.com/.well-known/openid-configuration"
                />
                <div class="el-form-item-tips">只在服务商使用非标准发现地址时修改。</div>
              </el-form-item>
              <el-form-item label="授权地址" prop="authUrl" class="sm:col-span-2">
                <el-input v-model="formData.authUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="Token 地址" prop="tokenUrl" class="sm:col-span-2">
                <el-input v-model="formData.tokenUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="用户信息地址" class="sm:col-span-2">
                <el-input v-model="formData.userInfoUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="JWKS 地址" prop="jwksUrl" class="sm:col-span-2">
                <el-input v-model="formData.jwksUrl" class="font-mono" />
              </el-form-item>
            </template>

            <template v-else-if="!isCustom && !isWework">
              <el-form-item label="授权地址" prop="authUrl" class="sm:col-span-2">
                <el-input v-model="formData.authUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="Token 地址" prop="tokenUrl" class="sm:col-span-2">
                <el-input v-model="formData.tokenUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="用户信息地址" prop="userInfoUrl" class="sm:col-span-2">
                <el-input v-model="formData.userInfoUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="账号唯一 ID 字段" prop="subjectField">
                <el-input v-model="formData.subjectField" class="font-mono" />
              </el-form-item>
            </template>
          </div>
        </el-collapse-item>
      </el-collapse>
    </el-form>

    <template #footer="{ close }">
      <div class="flex flex-wrap items-center justify-end gap-3">
        <span class="mr-auto hidden text-xs leading-5 text-secondary sm:inline">
          创建后会在登录页显示，建议马上测试授权
        </span>
        <el-button @click="close">取消</el-button>
        <el-button
          type="primary"
          :loading="creating || discovering"
          data-testid="sso-create-submit"
          @click="submitWithAdvanced"
        >
          创建
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import type { SsoConfigDraft } from '~/composables/admin/sso/types'
import { baseSsoConfig } from '~/composables/admin/sso/baseSsoConfig'
import { concatPath } from '~/utils'
import { spacedName, useSsoCreateForm } from '../composables/useSsoCreateForm'
import {
  SSO_POLICY_OPTIONS,
  SSO_PROTOCOL_OPTIONS,
  SSO_PROVIDER_GUIDE,
  ssoTrustedDomain,
} from '../ssoMeta'
import SsoCallbackBox from './SsoCallbackBox.vue'
import SsoChoiceCards from './SsoChoiceCards.vue'
import SsoEndpointSummary from './SsoEndpointSummary.vue'
import SsoFormStep from './SsoFormStep.vue'
import ArrowTopRightOnSquareIcon from '~icons/heroicons/arrow-top-right-on-square'
import KeyIcon from '~icons/heroicons/key'

const props = defineProps<{
  modelValue: boolean
  serverAddress: string
  provider: string | null
  creating?: boolean
}>()

const emit = defineEmits<{
  (_e: 'update:modelValue', _value: boolean): void
  (_e: 'create', _draft: SsoConfigDraft): void
}>()

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const {
  formRef,
  formData,
  selectedProvider,
  expandedSections,
  discovering,
  discoveryVerified,
  isCustom,
  requiresServiceAddress,
  callbackUrl,
  dialogTitle,
  serviceAddressLabel,
  serviceAddressPlaceholder,
  rules,
  selectTemplate,
  selectCustom,
  resetDialog,
  applyKnownOidcEndpoints,
  applyIssuerDiscoveryUrl,
  discoverOidc,
  handleProtocolChange,
  submit,
} = useSsoCreateForm(toRef(props, 'serverAddress'), (draft) => emit('create', draft))

watch(
  () => [props.modelValue, props.provider] as const,
  ([visible, provider]) => {
    if (!visible || !provider) return
    if (provider === 'custom') selectCustom()
    else selectTemplate(provider)
  },
  { immediate: true }
)

const template = computed(
  () => baseSsoConfig[selectedProvider.value as keyof typeof baseSsoConfig] || null
)
const templateName = computed(() => template.value?.name || '')
const templateIcon = computed(() => template.value?.icon || '')
const guide = computed(() => SSO_PROVIDER_GUIDE[selectedProvider.value || ''] || null)
const isWework = computed(() => formData.protocolType === 'WEWORK')
const stepOffset = computed(() => (isCustom.value ? 1 : 0))
const stepCount = computed(() => stepOffset.value + 3)
const callbackLabel = computed(() => guide.value?.callbackLabel || '回调地址 / Redirect URI')
const callbackPrefix = computed(() => `${concatPath(props.serverAddress, 'sso')}/`)
const trustedDomain = computed(() => ssoTrustedDomain(props.serverAddress))
const credentialDescription = computed(() => {
  if (isWework.value) return '在企业微信管理后台的应用详情页可以找到。'
  if (isCustom.value && formData.protocolType === 'OAUTH2') {
    return '填写服务商给出的 Client ID、Secret 和接口地址。'
  }
  return '创建应用后，服务商会给出 Client ID 和 Client Secret。'
})

const advancedProps = computed(() => {
  if (!isCustom.value) {
    return [
      'name',
      'scope',
      'discoveryUrl',
      'authUrl',
      'tokenUrl',
      'userInfoUrl',
      'jwksUrl',
      'subjectField',
    ]
  }
  return formData.protocolType === 'OIDC'
    ? ['scope', 'discoveryUrl', 'authUrl', 'tokenUrl', 'jwksUrl']
    : []
})

const submitWithAdvanced = async () => {
  await submit()
  const hiddenError = formRef.value?.fields.some(
    (field) => field.validateState === 'error' && advancedProps.value.includes(String(field.prop))
  )
  if (hiddenError) expandedSections.value = ['advanced']
}

const nameInputRef = ref<InputInstance>()
const serviceInputRef = ref<InputInstance>()
const issuerInputRef = ref<InputInstance>()
const corpInputRef = ref<InputInstance>()
const clientInputRef = ref<InputInstance>()
const focusReady = ref(false)
const focusFirstInput = useInputAutofocus(
  () =>
    isCustom.value
      ? nameInputRef.value
      : requiresServiceAddress.value
        ? serviceInputRef.value
        : isWework.value
          ? corpInputRef.value
          : clientInputRef.value,
  () => dialogVisible.value && focusReady.value && !!selectedProvider.value
)
const handleOpened = () => {
  focusReady.value = true
  void focusFirstInput()
}
</script>

<style scoped>
.zf-sso-create-dialog__form {
  @apply gap-8;
}

.zf-sso-create-dialog__icon-preview {
  @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-md border border-border-light bg-zf-tile;
}

.zf-sso-create-dialog__advanced {
  @apply border-t border-border-light;
}
</style>
