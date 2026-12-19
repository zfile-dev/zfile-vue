<template>
  <div>
    <AdminSettingGroup
      id="view-setting-onlyoffice"
      class="zf-admin-onlyoffice"
      variant="card"
      :hue="VIEW_SECTION_HUES['view-setting-onlyoffice']"
      :icon="ServerStackIcon"
      title="OnlyOffice"
      description="在线预览和编辑 Office 文档。"
      :changed-count="changes.sectionChanged('view-setting-onlyoffice')"
    >
      <template #action>
        <span
          class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs"
          :class="status.tone"
          data-testid="admin-onlyoffice-status"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true"></span>
          {{ status.label }}
        </span>
        <el-button
          link
          type="primary"
          aria-haspopup="dialog"
          data-testid="admin-onlyoffice-guide-open"
          @click="showGuide = true"
        >
          部署与排查
        </el-button>
      </template>

      <div class="zf-admin-setting-pad">
        <AdminSettingFieldRow>
          <AdminSettingField
            label="服务地址"
            label-for="onlyoffice-url"
            hint="支持 HTTP / HTTPS，可用域名根路径或反向代理子路径。留空即关闭。"
            v-bind="addressRow"
          >
            <el-input
              id="onlyoffice-url"
              ref="addressInputRef"
              v-model="config.onlyOfficeUrl"
              placeholder="https://office.example.com"
              data-testid="admin-onlyoffice-url"
              clearable
              @blur="handleAddressBlur"
            />
          </AdminSettingField>
          <AdminSettingField
            label="安全密钥（JWT Secret）"
            label-for="onlyoffice-secret"
            v-bind="changes.rowBinding('onlyOfficeSecret')"
          >
            <template #action>
              <button
                type="button"
                class="link text-xs"
                :aria-expanded="showJwtHelp"
                aria-controls="onlyoffice-jwt-help"
                data-testid="admin-onlyoffice-jwt-help"
                @click="showJwtHelp = !showJwtHelp"
              >
                {{ showJwtHelp ? '收起' : '怎么查看密钥' }}
              </button>
            </template>
            <el-input
              id="onlyoffice-secret"
              ref="secretInputRef"
              v-model="config.onlyOfficeSecret"
              type="password"
              show-password
              clearable
              autocomplete="new-password"
              placeholder="OnlyOffice 的 JWT 密钥"
            />
            <template v-if="!hasSecret" #hint>
              <span class="text-warning">未填写时只能预览，不能在线编辑。</span>
            </template>
          </AdminSettingField>
          <AdminSettingField
            label="安全回调地址（可选）"
            label-for="onlyoffice-callback-base-url"
            data-admin-search-keywords="OnlyOffice 回调地址 反向访问"
            span
            v-bind="changes.rowBinding('onlyOfficeCallbackBaseUrl')"
          >
            <el-input
              id="onlyoffice-callback-base-url"
              v-model="config.onlyOfficeCallbackBaseUrl"
              placeholder="https://pan.example.com"
              clearable
            />
            <template #hint>
              填写 OnlyOffice 访问 ZFile
              的基础地址，用于下载文档和回传状态。留空优先使用强制后端地址。
              <p
                v-if="automaticAddress && config.onlyOfficeUrl?.trim()"
                class="text-warning"
                role="status"
              >
                当前根据请求自动识别地址，可能受客户端请求头影响。公网部署建议填写固定地址。
              </p>
            </template>
          </AdminSettingField>
          <div
            class="col-span-full flex flex-wrap items-center gap-x-3 gap-y-1.5"
            data-testid="admin-onlyoffice-test"
          >
            <el-button :icon="SignalIcon" :loading="testing" @click="handleTest">
              测试连接
            </el-button>
            <span
              v-if="testResult"
              class="flex min-w-0 flex-1 basis-60 items-start gap-1.5 text-xs leading-5"
              :class="
                testResult.success
                  ? 'text-success'
                  : testResult.reachable
                    ? 'text-warning'
                    : 'text-danger'
              "
              role="status"
              aria-live="polite"
            >
              <span
                class="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-current"
                aria-hidden="true"
              ></span>
              <span class="min-w-0">
                {{ testResult.message }}
                <span v-if="testResult.version" class="ml-1.5 text-secondary">
                  版本 {{ testResult.version }}
                </span>
                <span v-if="testResult.costMs != null" class="ml-1.5 text-secondary">
                  {{ testResult.costMs }} ms
                </span>
                <el-button
                  v-if="testResult.suggestion"
                  link
                  type="primary"
                  size="small"
                  class="ml-1.5"
                  :aria-expanded="suggestionOpen"
                  :aria-controls="suggestionId"
                  data-testid="admin-onlyoffice-test-suggestion-toggle"
                  @click="suggestionOpen = !suggestionOpen"
                >
                  怎么解决
                  <i-heroicons-chevron-down
                    class="ml-0.5 h-3 w-3 transition-transform"
                    :class="{ 'rotate-180': suggestionOpen }"
                    aria-hidden="true"
                  />
                </el-button>
                <el-button
                  v-else-if="!testResult.success"
                  link
                  type="danger"
                  size="small"
                  class="ml-1.5"
                  @click="showGuide = true"
                >
                  查看排查
                </el-button>
              </span>
            </span>
            <div
              v-if="testResult?.suggestion && suggestionOpen"
              :id="suggestionId"
              class="zf-service-suggestion"
              data-testid="admin-onlyoffice-test-suggestion"
            >
              <p class="min-w-0 flex-1">{{ testResult.suggestion }}</p>
              <el-button
                v-if="!testResult.success"
                link
                type="primary"
                size="small"
                class="shrink-0"
                @click="showGuide = true"
              >
                查看排查
              </el-button>
            </div>
            <span v-if="!testResult" class="text-xs text-secondary">
              由 ZFile 服务器访问服务地址并校验密钥，无需先保存。
            </span>
          </div>
          <div v-if="addressHints" class="col-span-full space-y-3">
            <p
              v-if="!addressRow.error && addressFeedback.level === 'warning'"
              class="text-xs leading-5 text-warning"
              role="status"
            >
              {{ addressFeedback.message }}
            </p>
            <div v-if="addressFeedback.hasSubpath" class="text-xs leading-5 text-secondary">
              <p>反向代理需保留这些接口路径：</p>
              <code class="block break-all font-mono text-regular"
                >{{ addressFeedback.normalized }}/web-apps/apps/api/documents/api.js</code
              >
              <code class="block break-all font-mono text-regular"
                >{{ addressFeedback.normalized }}/healthcheck</code
              >
            </div>
            <LoopbackNetworkHint
              v-if="siteLoopback && config.onlyOfficeUrl"
              service-name="OnlyOffice"
              :current-hostname="siteHostname"
            />
          </div>
          <div
            v-if="showJwtHelp"
            id="onlyoffice-jwt-help"
            class="col-span-full space-y-2 rounded-zf-lg bg-zf-tile p-3 text-xs leading-5 text-regular"
          >
            <p>
              OnlyOffice 7.2 起默认开启 JWT，没有自定义时会自动生成随机密钥。Docker
              部署的在服务器上执行下面的命令查看，容器名按实际修改：
            </p>
            <ServiceCommandBlock :command="ONLYOFFICE_JWT_COMMAND" />
            <p class="text-secondary">不是 Docker 部署的，参考 OnlyOffice 官方文档。</p>
          </div>
        </AdminSettingFieldRow>
      </div>

      <ExtensionSlot
        name="admin.view-setting.onlyoffice"
        :has-secret="hasSecret"
        @focus-secret="focusField('secret')"
      />

      <ServiceSuffixStrip service="onlyoffice" :value="config.customOfficeSuffix" />
    </AdminSettingGroup>

    <ServiceGuideDialog
      v-model="showGuide"
      service="onlyoffice"
      :service-url="addressFeedback.normalized"
      :site-address="siteAddress"
      :site-loopback="siteLoopback"
      :secret-filled="hasSecret"
      :test-result="testResult"
      @focus-address="focusField('address')"
      @focus-secret="focusField('secret')"
    />
  </div>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import SignalIcon from '~icons/heroicons/signal'
import ServerStackIcon from '~icons/heroicons/server-stack'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import AdminSettingFieldRow from '~/components/admin/shared/AdminSettingFieldRow.vue'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import LoopbackNetworkHint from '~/components/admin/view-setting/LoopbackNetworkHint.vue'
import { testOnlyOfficeConfigReq } from '~/api/admin/admin-setting'
import type { ViewConfigVO } from '~/types/admin-setting'
import { assessOnlyOfficeAddress } from '~/utils/onlyOfficeAddress'
import { VIEW_SECTION_HUES, useViewFieldChanges } from '../view-fields'
import ServiceGuideDialog from './ServiceGuideDialog.vue'
import ServiceSuffixStrip from './ServiceSuffixStrip.vue'
import ServiceCommandBlock from './ServiceCommandBlock.vue'
import { ONLYOFFICE_JWT_COMMAND } from '../service-guide'
import { useServiceProbe, type ServiceProbeResult } from '../service-probe'

const props = defineProps<{
  siteAddress: string
  siteHostname: string
  siteLoopback: boolean
  automaticAddress: boolean
}>()

const config = defineModel<ViewConfigVO>('config', { required: true })
const changes = useViewFieldChanges()

const probe = useServiceProbe()
const showGuide = ref(false)
const showJwtHelp = ref(false)
const addressInputRef = ref<InputInstance>()
const secretInputRef = ref<InputInstance>()
const addressChecked = ref(false)
const addressRequired = ref(false)

const hasSecret = computed(() => !!config.value.onlyOfficeSecret?.trim())
const addressFeedback = computed(() =>
  assessOnlyOfficeAddress(config.value.onlyOfficeUrl || '', addressRequired.value)
)

const probeKey = computed(
  () => `${addressFeedback.value.normalized}|${config.value.onlyOfficeSecret || ''}`
)
const testing = computed(() => probe.testingOf('onlyoffice', probeKey.value))
const testResult = computed(() => probe.resultOf('onlyoffice', probeKey.value))
const suggestionOpen = ref(false)
const suggestionId = useId()

watch(testResult, () => {
  suggestionOpen.value = false
})

const addressRow = computed(() => {
  const binding = changes.rowBinding('onlyOfficeUrl')
  const blurError =
    addressChecked.value && addressFeedback.value.level === 'error'
      ? addressFeedback.value.message
      : ''
  return { ...binding, error: binding.error || blurError }
})

const addressHints = computed(
  () =>
    (!addressRow.value.error && addressFeedback.value.level === 'warning') ||
    addressFeedback.value.hasSubpath ||
    (props.siteLoopback && !!config.value.onlyOfficeUrl)
)

const status = computed(() => {
  if (!config.value.onlyOfficeUrl?.trim()) return { label: '未配置', tone: 'zf-tone--info' }
  if (testing.value) return { label: '检测中…', tone: 'zf-tone--info' }
  if (testResult.value?.success) {
    return {
      label: testResult.value.version ? `已连接 · v${testResult.value.version}` : '已连接',
      tone: 'zf-tone--success',
    }
  }
  if (testResult.value?.reachable) return { label: '配置有误', tone: 'zf-tone--warning' }
  if (testResult.value) return { label: '连接失败', tone: 'zf-tone--danger' }
  return { label: '已配置', tone: 'zf-tone--primary' }
})

const handleAddressBlur = () => {
  addressChecked.value = true
  const { level, normalized } = addressFeedback.value
  if (level !== 'error') config.value.onlyOfficeUrl = normalized
}

const focusField = async (field: 'address' | 'secret') => {
  await nextTick()
  const input = field === 'address' ? addressInputRef.value : secretInputRef.value
  input?.$el.scrollIntoView({ block: 'center' })
  input?.focus()
}

const requestTest = async (): Promise<ServiceProbeResult> => {
  const res = await testOnlyOfficeConfigReq({
    onlyOfficeUrl: addressFeedback.value.normalized,
    onlyOfficeSecret: config.value.onlyOfficeSecret,
  })
  const data = res?.data
  return {
    success: !!data?.success,
    reachable: !!data?.urlReachable,
    message: data?.message || (data?.success ? '连接成功' : '连接失败'),
    suggestion: data?.suggestion,
    version: data?.version,
    costMs: data?.costMs,
  }
}

const handleTest = () => {
  if (testing.value) return
  addressChecked.value = true
  addressRequired.value = true
  if (addressFeedback.value.level === 'error') {
    focusField('address')
    return
  }
  probe.run('onlyoffice', probeKey.value, requestTest)
}

const autoProbe = () => {
  if (config.value.onlyOfficeUrl?.trim() && addressFeedback.value.level !== 'error') {
    probe.ensure('onlyoffice', probeKey.value, requestTest)
  }
}

onMounted(autoProbe)

watch(
  () => config.value.onlyOfficeUrl,
  () => {
    if (addressRequired.value && config.value.onlyOfficeUrl) addressRequired.value = false
  }
)

watch(config, () => {
  addressChecked.value = false
  addressRequired.value = false
  autoProbe()
})
</script>

<style scoped>
.zf-admin-onlyoffice :deep(.zf-admin-setting-group__header) {
  @apply flex-nowrap items-center;
}
.zf-admin-onlyoffice :deep(.zf-admin-setting-group__header > .min-w-0) {
  min-width: 0;
}
.zf-admin-onlyoffice :deep(.zf-admin-setting-group__action) {
  @apply flex-col items-end gap-0.5 self-center;
}
.zf-admin-onlyoffice :deep(.zf-admin-setting-group__title) {
  @apply flex-wrap;
}
.zf-admin-onlyoffice :deep(.zf-admin-setting-group__description) {
  @apply max-sm:text-xs max-sm:leading-5;
}

.zf-service-suggestion {
  @apply flex w-full flex-wrap items-start gap-x-3 gap-y-1 rounded-zf-md bg-zf-tile px-3 py-2 text-xs leading-5 text-regular;
}
</style>
