<template>
  <ZDialog
    v-model="dialogVisible"
    :form-data="guardData"
    append-to-body
    destroy-on-close
    size="lg"
    dialog-class="zf-sso-edit-dialog zf-dialog-max-h-90"
  >
    <template #header>
      <ZDialogHeader v-if="item" :title="item.name || '未命名登录方式'" :subtitle="subtitle">
        <template #icon>
          <ImageSourceIcon
            v-if="item.icon"
            :icon="item.icon"
            :class="{ 'dark:invert': item.provider.toLowerCase() === 'github' }"
            :click-preview="false"
            :size="24"
          />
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
        这个登录方式在升级前创建，暂不会出现在登录页。核对下方「用户信息映射」，点「确认并保存」后就能测试授权和开启显示。
      </ZInfoCard>

      <SsoFormStep
        v-if="!confirmed"
        title="用户信息映射"
        description="从服务商返回的用户信息里取哪个字段，填到 ZFile 用户资料。"
      >
        <SsoMappingFields v-model="draft" />
      </SsoFormStep>

      <SsoFormStep :title="isWework ? '可信域名' : '回调地址'">
        <template v-if="guide?.manage" #aside>
          <a
            :href="guide.manage.url"
            target="_blank"
            rel="noopener noreferrer"
            :title="guide.where"
            class="inline-flex items-center gap-1 text-sm text-zp hover:underline"
            data-testid="sso-edit-manage-link"
          >
            {{ guide.manage.label }}
            <ArrowTopRightOnSquareIcon class="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </template>
        <SsoCallbackBox
          v-if="isWework"
          hide-label
          label="可信域名"
          :value="trustedDomain"
          test-id="sso-edit-callback"
        />
        <SsoCallbackBox
          v-else
          hide-label
          label="回调地址"
          :value="callbackUrl"
          test-id="sso-edit-callback"
        />
      </SsoFormStep>

      <SsoFormStep title="连接">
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
                  <el-button :loading="discovering" @click="discover()">读取配置</el-button>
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
      </SsoFormStep>

      <SsoFormStep title="外部账号未绑定时">
        <SsoChoiceCards
          v-model="draft.unboundPolicy"
          :options="SSO_POLICY_OPTIONS"
          label="外部账号未绑定时"
          test-id-prefix="sso-edit-policy"
        />
      </SsoFormStep>

      <SsoFormStep
        v-if="confirmed"
        title="用户信息映射"
        description="从服务商返回的用户信息里取哪个字段，填到 ZFile 用户资料。不确定字段名时，测试授权一次，按真实返回结果选择。"
      >
        <template #aside>
          <el-button
            link
            type="primary"
            :icon="PlayIcon"
            :disabled="!!testBlockedReason"
            :title="testBlockedReason"
            @click="emit('test')"
          >
            用测试结果选择
          </el-button>
        </template>
        <SsoMappingFields v-model="draft" />
      </SsoFormStep>

      <el-collapse v-model="advancedOpen" class="zf-sso-edit-dialog__advanced">
        <el-collapse-item name="advanced">
          <template #title>
            <span class="flex min-w-0 flex-col items-start leading-5">
              <span class="text-sm font-semibold text-primary">显示与高级参数</span>
              <span class="text-xs font-normal text-secondary">名称、图标、Scope、回调标识</span>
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
                  <ImageSourceIcon
                    v-if="draft.icon"
                    :icon="draft.icon"
                    :click-preview="false"
                    :size="20"
                  />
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
              v-if="!isWework && !(isCustom && draft.protocolType === 'OAUTH2')"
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

            <template v-else-if="!isCustom && !isWework">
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
      <div class="flex flex-wrap items-center justify-end gap-3">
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
        <span v-if="footerHint" class="text-xs leading-5 text-secondary">{{ footerHint }}</span>
        <el-button
          :icon="PlayIcon"
          :disabled="!!testBlockedReason"
          :title="testBlockedReason"
          data-testid="sso-edit-test"
          @click="emit('test')"
        >
          测试授权
        </el-button>
        <div class="flex shrink-0 items-center justify-end gap-3 max-sm:basis-full">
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
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import { concatPath } from '~/utils'
import { useSsoEditForm } from '../composables/useSsoEditForm'
import {
  SSO_POLICY_OPTIONS,
  SSO_PROVIDER_GUIDE,
  SSO_PROTOCOL_LABEL,
  isBuiltinSsoProvider,
  ssoTrustedDomain,
} from '../ssoMeta'
import SsoCallbackBox from './SsoCallbackBox.vue'
import SsoChoiceCards from './SsoChoiceCards.vue'
import SsoEndpointSummary from './SsoEndpointSummary.vue'
import SsoFormStep from './SsoFormStep.vue'
import SsoMappingFields from './SsoMappingFields.vue'
import ArrowTopRightOnSquareIcon from '~icons/heroicons/arrow-top-right-on-square'
import KeyIcon from '~icons/heroicons/key'
import PlayIcon from '~icons/heroicons/play'
import TrashIcon from '~icons/heroicons/trash'

const props = defineProps<{
  modelValue: boolean
  item: SsoConfigItem | null
  serverAddress: string
  saving?: boolean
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
  advancedOpen,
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
    isCustom.value = !isBuiltinSsoProvider(props.item.provider)
    resetTracking()
  },
  { immediate: true }
)

const guardData = computed(() => (draft.value ? { ...draft.value, enabled: undefined } : null))
const confirmed = computed(() => props.item?.identityConfigConfirmed !== false)
const dirty = computed(() => !!draft.value && snapshotOf(draft.value) !== baseline.value)
const isWework = computed(() => draft.value?.protocolType === 'WEWORK')
const subtitle = computed(() => {
  if (!props.item) return ''
  const protocol = SSO_PROTOCOL_LABEL[props.item.protocolType]
  return confirmed.value ? protocol : `${protocol} · 身份字段待确认`
})
const callbackUrl = computed(() =>
  concatPath(props.serverAddress, 'sso', draft.value?.provider || '', 'login/callback')
)
const guide = computed(() =>
  props.item && !isCustom.value ? SSO_PROVIDER_GUIDE[props.item.provider] || null : null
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
  @apply gap-8;
}

.zf-sso-edit-dialog__icon-preview {
  @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-md border border-border-light bg-zf-tile;
}

.zf-sso-edit-dialog__advanced {
  @apply border-t border-border-light;
}
</style>
