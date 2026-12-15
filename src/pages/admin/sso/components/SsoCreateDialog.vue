<template>
  <ZDialog
    v-model="dialogVisible"
    :form-data="formData"
    :before-close="closeWhenIdle"
    append-to-body
    destroy-on-close
    width="680px"
    dialog-class="zf-sso-create-dialog zf-dialog-max-h-90"
    @close="resetDialog"
    @opened="handleOpened"
    @closed="focusReady = false"
  >
    <template #header>
      <ZDialogHeader :title="dialogTitle">
        <template #icon>
          <SsoProviderIcon v-if="templateIcon" :icon="templateIcon" :size="24" />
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
      <SsoFormStep v-if="isCustom" title="选择协议并命名">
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

      <SsoCallbackBox
        :label="isWework ? '可信域名' : '回调地址'"
        :value="isWework ? trustedDomain : callbackUrl"
        :guide="guide"
        :ding-talk="isDingTalk"
        :prefix="callbackPrefix"
        suffix="/login/callback"
        :placeholder-segment="formData.provider ? '' : '先填写回调标识'"
        test-id="sso-create-callback"
      >
        <p v-if="isWework" class="text-xs leading-5 text-secondary">
          将域名设为应用的可信域名，并将 ZFile 服务器的公网出口 IP 加入「企业可信 IP」。
        </p>
        <p v-else-if="isDingTalk" class="text-xs leading-5 text-secondary">
          在「权限管理 → 个人权限」开通 {{ DINGTALK_PERSONAL_PERMISSIONS.read }}，如需手机号还要开通
          {{ DINGTALK_PERSONAL_PERMISSIONS.mobile }}。
        </p>
        <p v-else-if="!guide" class="text-xs leading-5 text-secondary">
          在身份服务中将此地址设为 Redirect URI。
        </p>
      </SsoCallbackBox>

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
            <el-input v-model="formData.weworkAgentId" class="font-mono" placeholder="如 1000002" />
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
                <el-button :loading="discovering" @click="discoverOidc()"
                  ><span class="text-regular">读取配置</span></el-button
                >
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
              <el-input v-model="formData.scope" class="font-mono" placeholder="如 profile email" />
            </el-form-item>
          </template>
        </template>
      </div>
      <SsoPolicyField v-model="formData.unboundPolicy" :ding-talk="isDingTalk" />
      <SsoLoginPolicy v-model:policy="formData.defaultLoginPolicy" :item="formData" />
      <el-collapse v-model="expandedSections" class="zf-sso-create-dialog__advanced">
        <SsoMappingSection :item="formData" creating />
        <el-collapse-item name="advanced">
          <template #title>
            <span class="flex items-center gap-2 text-sm font-medium text-primary">
              <i-lucide-sliders-horizontal class="h-4 w-4 text-secondary" />显示与高级参数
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
                  <SsoProviderIcon v-if="formData.icon" :icon="formData.icon" :size="20" />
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
              v-if="!isWework && !isDingTalk && !(isCustom && formData.protocolType === 'OAUTH2')"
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

            <template v-else-if="!isCustom && !isWework && !isDingTalk">
              <el-form-item label="授权地址" prop="authUrl" class="sm:col-span-2">
                <el-input v-model="formData.authUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="Token 地址" prop="tokenUrl" class="sm:col-span-2">
                <el-input v-model="formData.tokenUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="用户信息地址" prop="userInfoUrl" class="sm:col-span-2">
                <el-input v-model="formData.userInfoUrl" class="font-mono" />
              </el-form-item>
            </template>
          </div>
        </el-collapse-item>
      </el-collapse>
    </el-form>

    <template #footer="{ close }">
      <div class="zf-btn-row flex flex-wrap items-center justify-end gap-2">
        <span class="mr-auto text-xs text-secondary max-sm:basis-full">创建后将在登录页显示</span>
        <el-button :disabled="busy" @click="close">取消</el-button>
        <el-button
          :disabled="busy"
          :loading="action === 'create'"
          data-testid="sso-create-submit"
          @click="submitForm('create')"
          >仅创建</el-button
        >
        <el-button
          type="primary"
          :disabled="busy"
          :loading="action === 'test'"
          data-testid="sso-create-test"
          @click="submitForm('test')"
          >创建并测试</el-button
        >
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import SsoProviderIcon from './SsoProviderIcon.vue'
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import type { SsoConfigDraft } from '~/composables/admin/sso/types'
import { baseSsoConfig } from '~/composables/admin/sso/baseSsoConfig'
import { concatPath } from '~/utils'
import { revealSsoErrors } from '../composables/ssoFormSections'
import { useSsoCreateForm } from '../composables/useSsoCreateForm'
import {
  DINGTALK_PERSONAL_PERMISSIONS,
  SSO_PROTOCOL_OPTIONS,
  SSO_PROVIDER_GUIDE,
  ssoTrustedDomain,
} from '../ssoMeta'
import SsoCallbackBox from './SsoCallbackBox.vue'
import SsoLoginPolicy from './SsoLoginPolicy.vue'
import SsoPolicyField from './SsoPolicyField.vue'
import SsoMappingSection from './SsoMappingSection.vue'
import SsoChoiceCards from './SsoChoiceCards.vue'
import SsoEndpointSummary from './SsoEndpointSummary.vue'
import SsoFormStep from './SsoFormStep.vue'
import KeyIcon from '~icons/heroicons/key'

const props = defineProps<{
  modelValue: boolean
  serverAddress: string
  provider: string | null
  creating?: boolean
}>()

const emit = defineEmits<{
  (_e: 'update:modelValue', _value: boolean): void
  (_e: 'create', _draft: SsoConfigDraft, _testAfterCreate: boolean): void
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
} = useSsoCreateForm(toRef(props, 'serverAddress'))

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
const templateIcon = computed(() => template.value?.icon || '')
const guide = computed(() => SSO_PROVIDER_GUIDE[selectedProvider.value || ''])
const isWework = computed(() => formData.protocolType === 'WEWORK')
const isDingTalk = computed(() => formData.protocolType === 'DINGTALK')
const callbackPrefix = computed(() => `${concatPath(props.serverAddress, 'sso')}/`)
const trustedDomain = computed(() => ssoTrustedDomain(props.serverAddress))
const advancedProps = computed(() => {
  if (!isCustom.value) {
    return ['name', 'scope', 'discoveryUrl', 'authUrl', 'tokenUrl', 'userInfoUrl', 'jwksUrl']
  }
  return formData.protocolType === 'OIDC'
    ? ['scope', 'discoveryUrl', 'authUrl', 'tokenUrl', 'jwksUrl']
    : []
})

const action = ref<'create' | 'test'>()
const busy = computed(() => !!action.value || props.creating || discovering.value)

const closeWhenIdle = (done: () => void) => {
  if (!busy.value) done()
}

const submitForm = async (mode: 'create' | 'test') => {
  if (busy.value) return
  action.value = mode
  try {
    const draft = await submit()
    if (!dialogVisible.value) return
    if (draft) {
      emit('create', draft, mode === 'test')
      return
    }
    await revealSsoErrors(
      formRef.value,
      formData.protocolType,
      expandedSections,
      advancedProps.value
    )
  } finally {
    await nextTick()
    if (!props.creating) action.value = undefined
  }
}

watch(
  () => props.creating,
  (creating) => {
    if (!creating) action.value = undefined
  }
)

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
  @apply gap-6;
  --el-text-color-placeholder: var(--el-text-color-secondary);
  @media (max-width: 639px) {
    --el-font-size-base: 16px;
  }
}

.zf-sso-create-dialog__icon-preview {
  @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-md border border-border-light bg-zf-tile;
}

.zf-sso-create-dialog__advanced {
  @apply border-t border-border-light;
}
</style>
