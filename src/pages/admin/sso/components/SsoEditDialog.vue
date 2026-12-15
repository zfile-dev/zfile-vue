<template>
  <ZDialog
    v-model="dialogVisible"
    :form-data="guardData"
    append-to-body
    destroy-on-close
    width="680px"
    dialog-class="zf-sso-edit-dialog zf-dialog-max-h-90"
  >
    <template #header>
      <ZDialogHeader v-if="item" :title="`编辑${spacedName(item.name || '未命名登录方式')}`">
        <template #icon>
          <SsoProviderIcon v-if="item.icon" :icon="item.icon" :size="24" />
          <KeyIcon v-else class="h-5 w-5" aria-hidden="true" />
        </template>
      </ZDialogHeader>
    </template>

    <el-form
      v-if="draft"
      ref="formRef"
      :model="draft"
      :rules="rules"
      label-position="top"
      scroll-to-error
      :validate-on-rule-change="false"
      class="zf-dialog-form zf-sso-edit-dialog__form"
      @submit.prevent
    >
      <ZInfoCard v-if="!confirmed" type="warning" size="sm">
        <b class="font-semibold">身份字段待确认。</b>
        请核对下方映射，确认并保存后才能开启登录和测试授权。
      </ZInfoCard>

      <SsoFormStep v-if="!confirmed" title="用户信息映射">
        <SsoMappingFields v-model="draft" />
      </SsoFormStep>

      <SsoCallbackBox
        :label="isWework ? '可信域名' : '回调地址'"
        :value="isWework ? trustedDomain : callbackUrl"
        :guide="guide"
        :ding-talk="isDingTalk"
        editing
        test-id="sso-edit-callback"
      />
      <div class="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
        <template v-if="isWework">
          <el-form-item label="企业 ID（CorpID）" prop="weworkCorpId">
            <el-input v-model="draft.weworkCorpId" class="font-mono" />
          </el-form-item>
          <el-form-item label="应用 AgentId" prop="weworkAgentId">
            <el-input v-model="draft.weworkAgentId" class="font-mono" />
          </el-form-item>
          <el-form-item label="应用 Secret" class="sm:col-span-2">
            <el-input
              v-model="draft.weworkCorpSecret"
              type="password"
              show-password
              autocomplete="new-password"
              placeholder="已保存，留空表示不修改"
            />
          </el-form-item>
        </template>

        <template v-else>
          <el-form-item
            v-if="draft.protocolType === 'OIDC'"
            label="Issuer 地址"
            prop="issuer"
            class="sm:col-span-2"
          >
            <el-input
              v-model="draft.issuer"
              class="font-mono"
              placeholder="https://id.example.com/realms/company"
              @change="handleIssuerChange"
            >
              <template #append>
                <el-button :loading="discovering" @click="discover()"
                  ><span class="text-regular">读取配置</span></el-button
                >
              </template>
            </el-input>
            <SsoEndpointSummary
              v-if="draft.authUrl && draft.jwksUrl"
              caption="已读取 OIDC 配置"
              :auth-url="draft.authUrl"
              :token-url="draft.tokenUrl"
              :user-info-url="draft.userInfoUrl"
              :jwks-url="draft.jwksUrl"
            />
            <div v-else class="el-form-item-tips">
              Issuer 改过后要重新点「读取配置」，保存时也会自动读取。
            </div>
          </el-form-item>

          <el-form-item label="Client ID" prop="clientId">
            <el-input v-model="draft.clientId" class="font-mono" autocomplete="off" />
          </el-form-item>
          <el-form-item label="Client Secret" prop="clientSecret">
            <el-input
              v-model="draft.clientSecret"
              type="password"
              show-password
              autocomplete="new-password"
            />
          </el-form-item>

          <template v-if="isCustom && draft.protocolType === 'OAUTH2'">
            <el-form-item label="授权地址" prop="authUrl" class="sm:col-span-2">
              <el-input v-model="draft.authUrl" class="font-mono" />
            </el-form-item>
            <el-form-item label="Token 地址" prop="tokenUrl" class="sm:col-span-2">
              <el-input v-model="draft.tokenUrl" class="font-mono" />
            </el-form-item>
            <el-form-item label="用户信息地址" prop="userInfoUrl" class="sm:col-span-2">
              <el-input v-model="draft.userInfoUrl" class="font-mono" />
            </el-form-item>
            <el-form-item label="授权范围 Scope" prop="scope">
              <el-input v-model="draft.scope" class="font-mono" />
            </el-form-item>
          </template>
        </template>
      </div>
      <SsoPolicyField v-model="draft.unboundPolicy" :ding-talk="isDingTalk" />
      <SsoLoginPolicy v-model:policy="draft.defaultLoginPolicy" :item="draft" />
      <el-collapse v-model="expandedSections" class="zf-sso-edit-dialog__advanced">
        <SsoMappingSection v-if="confirmed" :item="draft" />
        <el-collapse-item name="advanced">
          <template #title>
            <span class="flex items-center gap-2 text-sm font-medium text-primary">
              <i-lucide-sliders-horizontal class="h-4 w-4 text-secondary" />显示与高级参数
            </span>
          </template>
          <div class="grid grid-cols-1 gap-x-4 gap-y-6 pt-2 sm:grid-cols-2">
            <el-form-item label="显示名称" prop="name">
              <el-input v-model="draft.name" />
              <div class="el-form-item-tips">登录页按钮上的文字。</div>
            </el-form-item>
            <el-form-item label="登录图标" prop="icon">
              <div class="flex w-full items-center gap-2">
                <span class="zf-sso-edit-dialog__icon-preview">
                  <SsoProviderIcon v-if="draft.icon" :icon="draft.icon" :size="20" />
                  <KeyIcon v-else class="h-4 w-4 text-placeholder" aria-hidden="true" />
                </span>
                <el-input
                  v-model="draft.icon"
                  class="min-w-0 flex-1"
                  placeholder="图片 URL、SVG 或 Base64"
                />
              </div>
            </el-form-item>
            <el-form-item
              v-if="!isWework && !isDingTalk && !(isCustom && draft.protocolType === 'OAUTH2')"
              label="授权范围 Scope"
              prop="scope"
            >
              <el-input v-model="draft.scope" class="font-mono" />
            </el-form-item>
            <el-form-item label="回调标识" prop="provider">
              <el-input v-model="draft.provider" class="font-mono" />
              <div class="el-form-item-tips">
                修改后要同步更新服务商里的回调地址，否则授权会失败。
              </div>
            </el-form-item>

            <template v-if="draft.protocolType === 'OIDC'">
              <el-form-item label="OIDC 发现地址" prop="discoveryUrl" class="sm:col-span-2">
                <el-input
                  v-model="draft.discoveryUrl"
                  class="font-mono"
                  placeholder="https://id.example.com/.well-known/openid-configuration"
                  @change="handleDiscoveryUrlChange"
                />
                <div class="el-form-item-tips">只在服务商使用非标准发现地址时修改。</div>
              </el-form-item>
              <el-form-item label="授权地址" prop="authUrl" class="sm:col-span-2">
                <el-input v-model="draft.authUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="Token 地址" prop="tokenUrl" class="sm:col-span-2">
                <el-input v-model="draft.tokenUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="用户信息地址" class="sm:col-span-2">
                <el-input v-model="draft.userInfoUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="JWKS 地址" prop="jwksUrl" class="sm:col-span-2">
                <el-input v-model="draft.jwksUrl" class="font-mono" />
              </el-form-item>
            </template>

            <template v-else-if="!isCustom && !isWework && !isDingTalk">
              <el-form-item label="授权地址" prop="authUrl" class="sm:col-span-2">
                <el-input v-model="draft.authUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="Token 地址" prop="tokenUrl" class="sm:col-span-2">
                <el-input v-model="draft.tokenUrl" class="font-mono" />
              </el-form-item>
              <el-form-item label="用户信息地址" prop="userInfoUrl" class="sm:col-span-2">
                <el-input v-model="draft.userInfoUrl" class="font-mono" />
              </el-form-item>
            </template>
          </div>
        </el-collapse-item>
      </el-collapse>
    </el-form>

    <template #footer="{ close }">
      <div class="zf-btn-row flex flex-wrap items-center justify-end gap-2">
        <el-button
          link
          type="danger"
          :icon="TrashIcon"
          class="mr-auto"
          data-testid="sso-edit-remove"
          @click="emit('remove')"
        >
          删除
        </el-button>
        <span
          v-if="footerHint"
          class="text-xs leading-5 text-secondary max-sm:order-first max-sm:basis-full max-sm:text-right"
          >{{ footerHint }}</span
        >
        <el-button
          v-if="confirmed"
          :icon="PlayIcon"
          :disabled="!!testBlockedReason"
          :title="testBlockedReason"
          data-testid="sso-edit-test"
          @click="emit('test')"
        >
          测试授权
        </el-button>
        <div class="zf-btn-row flex shrink-0 items-center justify-end gap-2">
          <el-button @click="close">取消</el-button>
          <el-button
            type="primary"
            :loading="saving || discovering"
            :disabled="confirmed && !dirty"
            data-testid="sso-edit-save"
            @click="save"
          >
            {{ confirmed ? '保存' : '确认并保存' }}
          </el-button>
        </div>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import SsoProviderIcon from './SsoProviderIcon.vue'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import { concatPath } from '~/utils'
import { useSsoEditForm } from '../composables/useSsoEditForm'
import { SSO_PROVIDER_GUIDE, isBuiltinSsoProvider, ssoTrustedDomain } from '../ssoMeta'
import SsoCallbackBox from './SsoCallbackBox.vue'
import SsoLoginPolicy from './SsoLoginPolicy.vue'
import SsoPolicyField from './SsoPolicyField.vue'
import SsoMappingSection from './SsoMappingSection.vue'
import { spacedName } from '../composables/useSsoCreateForm'
import SsoEndpointSummary from './SsoEndpointSummary.vue'
import SsoFormStep from './SsoFormStep.vue'
import SsoMappingFields from './SsoMappingFields.vue'
import KeyIcon from '~icons/heroicons/key'
import PlayIcon from '~icons/heroicons/play'
import TrashIcon from '~icons/heroicons/trash'

const props = defineProps<{
  modelValue: boolean
  item: SsoConfigItem | null
  serverAddress: string
  saving?: boolean
  openMapping?: boolean
}>()

const emit = defineEmits<{
  (_e: 'update:modelValue', _value: boolean): void
  (_e: 'save', _item: SsoConfigItem): void
  (_e: 'test'): void
  (_e: 'remove'): void
}>()

const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const draft = ref<SsoConfigItem>(null as unknown as SsoConfigItem)
const baseline = ref('')
const isCustom = ref(false)
const snapshotOf = (value: SsoConfigItem) => JSON.stringify({ ...value, enabled: undefined })

const {
  formRef,
  rules,
  discovering,
  expandedSections,
  resetTracking,
  handleIssuerChange,
  handleDiscoveryUrlChange,
  discover,
  validate,
} = useSsoEditForm(draft, isCustom)

watch(
  () => [props.modelValue, props.item?.id] as const,
  ([visible]) => {
    if (!visible || !props.item) return
    draft.value = JSON.parse(JSON.stringify(props.item))
    baseline.value = snapshotOf(draft.value)
    isCustom.value =
      !isBuiltinSsoProvider(props.item.provider) ||
      (props.item.provider === 'dingtalk' && props.item.protocolType !== 'DINGTALK')
    resetTracking()
    if (props.openMapping) expandedSections.value = ['mapping']
  },
  { immediate: true }
)

const guardData = computed(() => (draft.value ? { ...draft.value, enabled: undefined } : null))
const confirmed = computed(() => props.item?.identityConfigConfirmed !== false)
const dirty = computed(() => !!draft.value && snapshotOf(draft.value) !== baseline.value)
const isWework = computed(() => draft.value?.protocolType === 'WEWORK')
const isDingTalk = computed(() => draft.value?.protocolType === 'DINGTALK')
const callbackUrl = computed(() =>
  concatPath(props.serverAddress, 'sso', draft.value?.provider || '', 'login/callback')
)
const guide = computed(() =>
  props.item && !isCustom.value ? SSO_PROVIDER_GUIDE[props.item.provider] : undefined
)
const trustedDomain = computed(() => ssoTrustedDomain(props.serverAddress))

const testBlockedReason = computed(() => {
  if (!confirmed.value) return '确认身份字段后才能测试'
  if (dirty.value) return '保存后才能测试'
  if (!props.item?.enabled) return '开启登录页显示后才能测试'
  return ''
})
const footerHint = computed(() => {
  if (!confirmed.value) return ''
  if (dirty.value) return '有未保存的修改'
  return testBlockedReason.value
})

const save = async () => {
  if (!props.item || !(await validate())) return
  emit('save', { ...draft.value, enabled: props.item.enabled })
}
</script>

<style scoped>
.zf-sso-edit-dialog__form {
  @apply gap-6;
  @media (max-width: 639px) {
    --el-font-size-base: 16px;
  }
}

.zf-sso-edit-dialog__icon-preview {
  @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-md border border-border-light bg-zf-tile;
}

.zf-sso-edit-dialog__advanced {
  @apply border-t border-border-light;
}
</style>
