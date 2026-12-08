<template>
  <ZDialog
    :model-value="visible"
    :form-data="{ callback, accessToken, refreshToken, bulkText }"
    :title="provider.name"
    size="lg"
    top="5vh"
    append-to-body
    dialog-class="zf-dialog-max-h-90 zf-dialog-content-flex-col zf-storage-oauth-dialog"
    @update:model-value="emit('update:visible', $event)"
    @closed="emit('closed')"
  >
    <template #header>
      <ZDialogHeader :title="provider.name" subtitle="获取授权结果，填入当前存储源。">
        <template #icon><AdminStorageTypeIcon :type="type" :size="28" /></template>
      </ZDialogHeader>
    </template>
    <div class="zf-oauth-flow" :class="{ 'zf-oauth-flow--baidu': isBaidu }">
      <section class="zf-oauth-step" :class="{ 'zf-oauth-step--done': started }">
        <div class="zf-oauth-step__marker">
          <CheckIcon v-if="started" class="h-4 w-4" /><span v-else>1</span>
        </div>
        <div class="min-w-0">
          <div class="zf-oauth-step__heading">
            <h3>{{ started ? '已打开授权页面' : '前往授权页面' }}</h3>
            <el-button
              :type="started ? undefined : 'primary'"
              :loading="preparing"
              :disabled="!session || exchanging"
              :icon="OpenIcon"
              @click="openAuthorization"
            >
              {{ started ? '重新打开' : '前往授权' }}
            </el-button>
          </div>
          <div class="mt-1 flex flex-wrap items-center gap-x-4 text-xs text-secondary">
            <span>{{
              started ? '在授权页登录并同意授权。' : '已有授权结果可直接填写第 3 步。'
            }}</span>
            <el-button
              v-if="started"
              link
              :icon="CopyIcon"
              :disabled="exchanging"
              @click="copyAuthorization"
              >复制链接</el-button
            >
            <span v-if="copyHint" role="status">{{ copyHint }}</span>
          </div>
          <p v-if="authorizationError" class="zf-oauth-error" role="alert">
            <ExclamationCircleIcon class="h-4 w-4 shrink-0 text-danger" />{{ authorizationError }}
            <el-button link :disabled="preparing" @click="prepare">重试</el-button>
          </p>
        </div>
      </section>
      <section
        class="zf-oauth-step zf-oauth-step--preview"
        :class="{ 'zf-oauth-step--done': valid }"
      >
        <div class="zf-oauth-step__marker">
          <CheckIcon v-if="valid" class="h-4 w-4" /><span v-else>2</span>
        </div>
        <div class="zf-oauth-step__preview">
          <h3>{{ isBaidu ? '复制授权码' : '复制授权结果' }}</h3>
          <p class="zf-oauth-step__instruction">{{ instruction }}</p>
          <OAuthResultPreview
            :baidu="isBaidu"
            :mode="mode"
            :redirect-uri="previewRedirect"
            :result-name="provider.resultName"
            :active="started && !valid"
            :local="callbackMode === 'localhost'"
          />
        </div>
      </section>
      <section class="zf-oauth-step zf-oauth-step--result">
        <div class="zf-oauth-step__marker">3</div>
        <div class="min-w-0">
          <div class="zf-oauth-step__heading zf-oauth-step__result-heading">
            <h3>{{ isBaidu ? '填入授权码' : '填入授权结果' }}</h3>
            <ZFilterSegment
              v-if="!isBaidu"
              v-model="mode"
              :options="RESULT_OPTIONS"
              :disabled="exchanging"
              :responsive="false"
              aria-label="授权结果格式"
            />
          </div>
          <div v-if="mode === 'url'">
            <div
              class="zf-oauth-paste"
              :class="{ 'zf-oauth-paste--invalid': !!(error || parsed.error) }"
            >
              <label :for="callbackInputId" class="sr-only">{{
                isBaidu ? '授权码' : '回调 URL'
              }}</label>
              <textarea
                :id="callbackInputId"
                ref="callbackInput"
                v-model="callback"
                :disabled="exchanging"
                :aria-invalid="!!(error || parsed.error)"
                :aria-describedby="error || parsed.error ? errorId : undefined"
                :placeholder="
                  isBaidu
                    ? '粘贴百度结果页中的授权码，校验后自动换取令牌'
                    : '粘贴地址栏中的完整回调 URL，校验后自动换取令牌'
                "
                spellcheck="false"
              ></textarea>
              <div class="zf-oauth-paste__bottom">
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="check in parsed.checks"
                    :key="check.label"
                    class="zf-oauth-check"
                    :class="{ 'zf-oauth-check--invalid': !check.ok }"
                  >
                    <CheckIcon v-if="check.ok" class="h-3 w-3 text-success" /><XMarkIcon
                      v-else
                      class="h-3 w-3 text-danger"
                    />{{ check.label }}
                  </span>
                </div>
                <el-button
                  size="small"
                  :icon="ClipboardIcon"
                  :disabled="exchanging || preparing"
                  @click="pasteResult"
                  >粘贴</el-button
                >
              </div>
            </div>
            <p v-if="error || parsed.error" :id="errorId" class="zf-oauth-error" role="alert">
              <ExclamationCircleIcon class="h-4 w-4 shrink-0 text-danger" />{{
                error || parsed.error
              }}
            </p>
            <div class="zf-oauth-network">
              <label :for="proxyInputId" class="shrink-0 text-xs text-secondary">网络代理</label>
              <el-select
                :id="proxyInputId"
                v-model="proxyId"
                clearable
                placeholder="不使用代理（服务器直连）"
                :disabled="exchanging"
                :loading="proxyLoading"
                @visible-change="onProxySelectVisibleChange"
              >
                <el-option
                  v-for="option in proxyOptions"
                  :key="option.id"
                  :label="`${option.name} (${option.host}:${option.port})`"
                  :value="option.id"
                >
                  <span>{{ option.name }} ({{ option.host }}:{{ option.port }})</span>
                  <ZStatusBadge
                    :type="proxyHealthBadgeType(option.id)"
                    size="sm"
                    dot
                    class="ml-2"
                    >{{ proxyHealthLabel(option.id) }}</ZStatusBadge
                  >
                </el-option>
              </el-select>
              <el-button link :disabled="exchanging" @click="proxyDialogVisible = true"
                >管理代理池</el-button
              >
            </div>
          </div>
          <div v-else>
            <div v-if="bulkOpen" class="zf-oauth-bulk">
              <label :for="bulkInputId" class="text-xs text-secondary">完整授权结果（JSON）</label>
              <el-input
                :id="bulkInputId"
                v-model="bulkText"
                type="textarea"
                :rows="3"
                placeholder='{"accessToken":"...","refreshToken":"...","expiresAt":...}'
              />
              <div class="flex justify-end gap-3">
                <el-button link @click="bulkOpen = false">分别填写</el-button
                ><el-button size="default" @click="parseBulk">提取令牌</el-button>
              </div>
            </div>
            <template v-else>
              <div class="zf-oauth-tokens">
                <div>
                  <label :for="accessInputId">访问令牌 <span>Access Token</span></label
                  ><el-input
                    :id="accessInputId"
                    ref="accessInput"
                    v-model="accessToken"
                    type="password"
                    show-password
                    autocomplete="new-password"
                    placeholder="粘贴完整 Access Token"
                  />
                </div>
                <div>
                  <label :for="refreshInputId">刷新令牌 <span>Refresh Token</span></label
                  ><el-input
                    :id="refreshInputId"
                    ref="refreshInput"
                    v-model="refreshToken"
                    type="password"
                    show-password
                    autocomplete="new-password"
                    placeholder="粘贴完整 Refresh Token"
                  />
                </div>
              </div>
              <div class="mt-2 flex flex-wrap items-center justify-between text-xs text-secondary">
                <span>填写两个完整令牌，保存存储源后生效。</span
                ><el-button link @click="bulkOpen = true">粘贴完整授权结果</el-button>
              </div>
            </template>
            <p v-if="error" class="zf-oauth-error" role="alert">
              <ExclamationCircleIcon class="h-4 w-4 shrink-0 text-danger" />{{ error }}
            </p>
          </div>
        </div>
      </section>
    </div>
    <NetworkProxyManageDialog v-model:visible="proxyDialogVisible" @closed="loadProxyOptions" />
    <template #footer="{ close }">
      <div class="zf-oauth-footer">
        <span class="flex items-center gap-2 text-xs text-secondary" role="status"
          ><ArrowPathIcon v-if="exchanging" class="h-4 w-4 animate-spin text-zp" /><span
            v-else
            class="h-1.5 w-1.5 rounded-full bg-warning"
          ></span
          >{{ statusText }}</span
        >
        <div class="flex items-center gap-3">
          <el-button v-if="mode === 'url'" link :disabled="exchanging || preparing" @click="restart"
            >重新生成链接</el-button
          >
          <el-button @click="close">取消</el-button>
          <el-button v-if="mode === 'token'" type="primary" @click="fillTokens">填入表单</el-button>
        </div>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import type { InputInstance } from 'element-plus'
import type { OAuthCredentialResult } from '~/types/admin/storage-oauth'
import { useNetworkProxySelect } from '~/composables/admin/storage/useNetworkProxySelect'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZDialogHeader from '~/components/common/dialog/ZDialogHeader.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import NetworkProxyManageDialog from '~/components/admin/proxy/NetworkProxyManageDialog.vue'
import OAuthResultPreview from './OAuthResultPreview.vue'
import { oauthProviders } from './oauth-authorization'
import { useOAuthAuthorization } from '../composables/useOAuthAuthorization'
import CopyIcon from '~icons/heroicons/document-duplicate'
import OpenIcon from '~icons/heroicons/arrow-top-right-on-square'
import ClipboardIcon from '~icons/heroicons/clipboard-document'
import CheckIcon from '~icons/heroicons/check'
import XMarkIcon from '~icons/heroicons/x-mark'
import ArrowPathIcon from '~icons/heroicons/arrow-path'
import ExclamationCircleIcon from '~icons/heroicons/exclamation-circle'

const props = withDefaults(
  defineProps<{
    visible: boolean
    type: string
    clientId?: string
    clientSecret?: string
    redirectUri?: string
    callbackMode?: string
    currentProxyId?: number
  }>(),
  {
    clientId: '',
    clientSecret: '',
    redirectUri: '',
    callbackMode: 'localhost',
    currentProxyId: undefined,
  }
)
const emit = defineEmits<{
  'update:visible': [value: boolean]
  success: [result: OAuthCredentialResult]
  closed: []
}>()
const {
  mode,
  session,
  started,
  preparing,
  exchanging,
  callback,
  proxyId,
  accessToken,
  refreshToken,
  bulkText,
  bulkOpen,
  error,
  authorizationError,
  copyHint,
  isBaidu,
  parsed,
  valid,
  prepare,
  openAuthorization,
  restart,
  copyAuthorization,
  paste,
  parseBulk,
  importTokens,
} = useOAuthAuthorization(props, (result) => {
  emit('success', result)
  emit('update:visible', false)
})
const provider = computed(() => oauthProviders[props.type])
const previewRedirect = computed(
  () =>
    session.value?.redirectUri ||
    props.redirectUri ||
    `http://localhost:18998${provider.value.callbackPath}`
)
const instruction = computed(() =>
  isBaidu.value
    ? '点击百度结果页的「复制授权码」，返回这里粘贴。'
    : mode.value === 'token'
      ? '复制结果页中的 Access Token 和 Refresh Token。'
      : props.callbackMode === 'localhost'
        ? '复制地址栏中的完整 URL；页面无法访问也可以继续。'
        : '复制完整回调 URL；若页面已显示令牌，切换下方「已有令牌」。'
)
const statusText = computed(() =>
  exchanging.value
    ? '正在换取令牌…'
    : mode.value === 'token'
      ? '填写后保存生效'
      : error.value || parsed.value.error
        ? '请检查授权结果'
        : started.value
          ? '等待授权结果'
          : '准备授权'
)
const RESULT_OPTIONS = [
  { label: '回调 URL', value: 'url' },
  { label: '已有令牌', value: 'token' },
]
const callbackInputId = useId()
const proxyInputId = useId()
const accessInputId = useId()
const refreshInputId = useId()
const bulkInputId = useId()
const errorId = useId()
const callbackInput = ref<HTMLTextAreaElement>()
const accessInput = ref<InputInstance>()
const refreshInput = ref<InputInstance>()
const proxyDialogVisible = ref(false)
const {
  proxyOptions,
  proxyLoading,
  loadProxyOptions,
  onProxySelectVisibleChange,
  proxyHealthBadgeType,
  proxyHealthLabel,
} = useNetworkProxySelect()
watch(
  () => props.visible,
  (visible) => {
    if (visible && props.currentProxyId != null) loadProxyOptions()
  }
)
async function pasteResult() {
  await paste()
  if (error.value) callbackInput.value?.focus()
}
function fillTokens() {
  importTokens()
  if (error.value) {
    if (!accessToken.value.trim()) accessInput.value?.focus()
    else refreshInput.value?.focus()
  }
}
</script>

<style>
.el-dialog.zf-storage-oauth-dialog:not(.zf-dialog--fullscreen) {
  height: min(680px, 90vh);
}
</style>
<style scoped>
.zf-oauth-flow {
  @apply flex min-h-0 flex-1 flex-col gap-2.5 pb-1;
}
.zf-oauth-step {
  @apply relative grid shrink-0 gap-3;
  grid-template-columns: 30px minmax(0, 1fr);
}
.zf-oauth-step:not(:last-child)::before {
  content: '';
  position: absolute;
  top: 34px;
  bottom: -4px;
  left: 14px;
  width: 1px;
  background: var(--el-border-color-light);
}
.zf-oauth-step--done:not(:last-child)::before {
  background: var(--el-color-success-light-5);
}
.zf-oauth-step__marker {
  @apply flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zp text-sm font-semibold text-on-zp;
}
.zf-oauth-step--done .zf-oauth-step__marker {
  background: var(--el-color-success);
}
.zf-oauth-step h3 {
  @apply text-sm font-semibold leading-7 text-primary;
}
.zf-oauth-step__heading {
  @apply flex min-h-8 items-center justify-between gap-3;
}
.zf-oauth-step--preview {
  flex: 1;
  min-height: 150px;
}
.zf-oauth-step__preview {
  @apply flex min-h-0 flex-col;
}
.zf-oauth-step__instruction {
  @apply mb-1.5 text-xs leading-5 text-secondary;
}
.zf-oauth-step--result {
  min-height: 188px;
}
.zf-oauth-step__result-heading {
  @apply mb-1.5;
  min-height: 32px;
}
.zf-oauth-paste {
  @apply overflow-hidden rounded-zf-md border border-border bg-surface focus-within:border-zp;
}
.zf-oauth-paste--invalid {
  border-color: var(--el-color-danger);
}
.zf-oauth-paste textarea {
  @apply block w-full resize-none bg-transparent px-3 pb-1 pt-3 font-mono text-sm leading-5 text-primary outline-none;
  height: 56px;
}
.zf-oauth-paste textarea::placeholder {
  @apply font-sans text-placeholder;
}
.zf-oauth-paste__bottom {
  @apply flex min-h-9 items-center justify-between gap-2 px-2 pb-2;
}
.zf-oauth-paste__bottom > .el-button {
  @apply ml-auto;
}
.zf-oauth-check {
  @apply inline-flex items-center gap-1 rounded-zf-sm px-1.5 py-0.5 text-xs text-primary;
  background: var(--el-color-success-light-9);
}
.zf-oauth-check--invalid {
  background: var(--el-color-danger-light-9);
}
.zf-oauth-error {
  @apply mt-2 flex items-start gap-1.5 text-xs leading-5 text-primary;
}
.zf-oauth-network {
  @apply mt-2 flex items-center gap-3;
}
.zf-oauth-network .el-select {
  @apply min-w-0 flex-1;
  max-width: 320px;
}
.zf-oauth-tokens {
  @apply grid grid-cols-2 gap-3;
}
.zf-oauth-tokens label {
  @apply mb-1.5 block text-xs font-medium text-primary;
}
.zf-oauth-tokens label span {
  @apply ml-1 text-xs font-normal text-secondary;
}
.zf-oauth-bulk {
  @apply space-y-2;
}
.zf-oauth-footer {
  @apply flex items-center justify-between gap-3;
}
@media (min-width: 641px) and (max-height: 760px) {
  .zf-oauth-step--preview {
    min-height: 120px;
  }
}
@media (max-width: 640px) {
  .zf-oauth-step {
    grid-template-columns: 24px minmax(0, 1fr);
    gap: 10px;
  }
  .zf-oauth-step__marker {
    @apply h-6 w-6 text-xs;
  }
  .zf-oauth-step:not(:last-child)::before {
    left: 11px;
    top: 31px;
  }
  .zf-oauth-step--preview {
    min-height: 172px;
  }
  .zf-oauth-step__instruction {
    min-height: 40px;
  }
  .zf-oauth-step--result {
    min-height: 278px;
  }
  .zf-oauth-flow--baidu .zf-oauth-step--result {
    min-height: 195px;
  }
  .zf-oauth-step__result-heading {
    @apply block;
  }
  .zf-oauth-step__result-heading .zf-filter-segment {
    @apply mt-1 w-full;
  }
  .zf-oauth-tokens {
    @apply grid-cols-1;
  }
  .zf-oauth-paste textarea {
    font-size: 16px;
  }
  .zf-oauth-check {
    font-size: 10px;
  }
  .zf-oauth-paste__bottom {
    @apply flex-wrap;
  }
  .zf-oauth-network {
    @apply gap-2;
  }
  .zf-oauth-network > .el-button {
    font-size: 11px;
  }
  .zf-oauth-footer {
    @apply flex-wrap;
  }
}
</style>
