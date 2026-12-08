<template>
  <AdminSettingGroup
    id="view-setting-kkfileview"
    variant="card"
    :hue="VIEW_SECTION_HUES['view-setting-kkfileview']"
    :icon="ServerStackIcon"
    title="kkFileView"
    description="在线预览 Office、CAD、压缩包等上百种格式。"
    :changed-count="changes.sectionChanged('view-setting-kkfileview')"
  >
    <template #action>
      <span
        class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs"
        :class="status.tone"
        data-testid="admin-kkfileview-status"
      >
        <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true"></span>
        {{ status.label }}
      </span>
      <el-button
        link
        type="primary"
        aria-haspopup="dialog"
        data-testid="admin-kkfileview-guide-open"
        @click="showGuide = true"
      >
        部署与排查
      </el-button>
    </template>

    <div class="zf-admin-setting-pad">
      <AdminSettingFieldRow>
        <AdminSettingField
          label="服务地址"
          label-for="kkfileview-url"
          hint="以 http:// 或 https:// 开头。留空即关闭。"
          v-bind="addressRow"
        >
          <el-input
            id="kkfileview-url"
            ref="addressInputRef"
            v-model="config.kkFileViewUrl"
            placeholder="https://kk.example.com"
            clearable
            @blur="addressChecked = true"
          />
        </AdminSettingField>
        <AdminSettingField
          label="实例访问密钥"
          label-for="kkfileview-access-key"
          hint="需与实例配置一致；会出现在预览地址中，访问者可见。"
          v-bind="changes.rowBinding('kkFileViewAccessKey')"
        >
          <el-input
            id="kkfileview-access-key"
            v-model="config.kkFileViewAccessKey"
            type="password"
            show-password
            clearable
            autocomplete="new-password"
            placeholder="实例启用访问密钥时填写"
          />
        </AdminSettingField>
        <div
          v-if="serviceUrl"
          class="col-span-full flex flex-wrap items-center gap-x-3 gap-y-1.5"
          data-testid="admin-kkfileview-test"
        >
          <el-button :icon="SignalIcon" :loading="testing" @click="handleTest"> 检测 </el-button>
          <span
            v-if="testResult"
            class="flex min-w-0 flex-1 basis-60 items-start gap-1.5 text-xs leading-5"
            :class="testResult.success ? 'text-success' : 'text-danger'"
            role="status"
            aria-live="polite"
          >
            <span
              class="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-current"
              aria-hidden="true"
            ></span>
            <span class="min-w-0">
              {{ testResult.message }}
              <span v-if="testResult.costMs != null" class="ml-1.5 text-secondary">
                {{ testResult.costMs }} ms
              </span>
              <el-button
                v-if="!testResult.success"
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
          <span v-else class="text-xs text-secondary">
            从当前浏览器访问服务地址，检查预览页能否打开。
          </span>
        </div>
        <div
          v-if="isMixedContentRisk || (siteLoopback && config.kkFileViewUrl)"
          class="col-span-full space-y-3"
        >
          <ZInfoCard
            v-if="isMixedContentRisk"
            type="warning"
            size="sm"
            title="协议不一致（Mixed Content）"
          >
            当前站点通过 HTTPS 访问，但 kkFileView 地址使用 HTTP，浏览器会拦截预览请求。请为
            kkFileView 配置 HTTPS 证书或反向代理。
          </ZInfoCard>
          <LoopbackNetworkHint
            v-if="siteLoopback && config.kkFileViewUrl"
            service-name="kkFileView"
            :current-hostname="siteHostname"
          />
        </div>
      </AdminSettingFieldRow>
    </div>

    <div class="zf-admin-setting-pad">
      <AdminSettingFieldRow>
        <AdminSettingField
          label="预览打开方式"
          hint="内嵌弹窗可在标题栏提供按钮，在新标签页打开当前文件。"
          v-bind="changes.rowBinding('kkFileViewOpenMode')"
        >
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
            <ZFilterSegment
              v-model="config.kkFileViewOpenMode"
              :options="openModeOptions"
              :responsive="false"
              aria-label="kkFileView 预览打开方式"
            />
            <el-checkbox
              v-if="config.kkFileViewOpenMode === 'iframe'"
              v-model="config.kkFileViewShowNewTabButton"
              class="!mr-0"
              data-testid="admin-kkfileview-new-tab-button"
            >
              允许在新标签页打开
            </el-checkbox>
          </div>
        </AdminSettingField>
        <AdminSettingField
          hint="可插入当前用户的用户名、昵称和预览时间，未设置昵称时使用用户名，未登录时显示为「访客」；水印由预览地址参数控制，不能作为强制防泄漏措施。"
          v-bind="changes.rowBinding('kkFileViewWatermark')"
        >
          <template #label>
            <span class="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
              <el-switch
                v-model="config.kkFileViewWatermarkEnabled"
                size="small"
                aria-label="动态水印"
                data-testid="admin-kkfileview-watermark-enabled"
              />
              动态水印
            </span>
          </template>
          <template v-if="config.kkFileViewWatermarkEnabled" #action>
            <span class="text-xs text-secondary">插入</span>
            <button
              v-for="variable in watermarkVariables"
              :key="variable.token"
              type="button"
              class="-mx-1.5 rounded-zf-sm px-1.5 py-0.5 text-xs text-zp hover:bg-zp/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
              :aria-label="`插入${variable.label}变量 ${variable.token}`"
              @click="insertWatermarkVariable(variable.token)"
            >
              {{ variable.label }}
            </button>
          </template>
          <el-input
            v-if="config.kkFileViewWatermarkEnabled"
            id="kkfileview-watermark"
            ref="watermarkInputRef"
            v-model="config.kkFileViewWatermarkText"
            type="textarea"
            :rows="2"
            placeholder="水印模板"
            aria-label="水印模板"
          />
        </AdminSettingField>
      </AdminSettingFieldRow>
    </div>

    <ServiceSuffixStrip service="kkfileview" :value="config.customKkFileViewSuffix" />

    <ServiceGuideDialog
      v-model="showGuide"
      service="kkfileview"
      :service-url="serviceUrl"
      :test-result="testResult"
      :site-address="siteAddress"
      :site-loopback="siteLoopback"
      @focus-address="focusAddress"
    />
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import ServerStackIcon from '~icons/heroicons/server-stack'
import SignalIcon from '~icons/heroicons/signal'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import AdminSettingFieldRow from '~/components/admin/shared/AdminSettingFieldRow.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import LoopbackNetworkHint from '~/components/admin/view-setting/LoopbackNetworkHint.vue'
import type { ViewConfigVO } from '~/types/admin-setting'
import { VIEW_SECTION_HUES, useViewFieldChanges } from '../view-fields'
import { isKkFileViewUrlInvalid, KK_FILE_VIEW_URL_ERROR } from '../service-guide'
import ServiceGuideDialog from './ServiceGuideDialog.vue'
import ServiceSuffixStrip from './ServiceSuffixStrip.vue'
import { probeFromBrowser, useServiceProbe } from '../service-probe'

defineProps<{
  siteAddress: string
  siteHostname: string
  siteLoopback: boolean
}>()

const config = defineModel<ViewConfigVO>('config', { required: true })
const changes = useViewFieldChanges()

const probe = useServiceProbe()
const showGuide = ref(false)
const addressChecked = ref(false)
const addressInputRef = ref<InputInstance>()
const watermarkInputRef = ref<InputInstance>()

const openModeOptions = [
  { value: 'newTab', label: '新标签页' },
  { value: 'iframe', label: '内嵌弹窗' },
]

const watermarkVariables = [
  { label: '站点名', token: '{siteName}' },
  { label: '用户名', token: '{username}' },
  { label: '昵称', token: '{nickname}' },
  { label: '预览时间', token: '{time}' },
]

const addressRow = computed(() => {
  const binding = changes.rowBinding('kkFileViewUrl')
  const blurError =
    addressChecked.value && isKkFileViewUrlInvalid(config.value.kkFileViewUrl)
      ? KK_FILE_VIEW_URL_ERROR
      : ''
  return { ...binding, error: binding.error || blurError }
})

const serviceUrl = computed(() => (config.value.kkFileViewUrl || '').trim())
const testing = computed(() => probe.testingOf('kkfileview', serviceUrl.value))
const testResult = computed(() => probe.resultOf('kkfileview', serviceUrl.value))

const status = computed(() => {
  if (!serviceUrl.value) return { label: '未配置', tone: 'zf-tone--info' }
  if (addressRow.value.error) return { label: '地址无效', tone: 'zf-tone--danger' }
  if (testing.value) return { label: '检测中…', tone: 'zf-tone--info' }
  if (testResult.value?.success) return { label: '可访问', tone: 'zf-tone--success' }
  if (testResult.value) return { label: '无法访问', tone: 'zf-tone--danger' }
  return { label: '已配置', tone: 'zf-tone--primary' }
})

const handleTest = () => {
  addressChecked.value = true
  if (testing.value || isKkFileViewUrlInvalid(serviceUrl.value)) return
  const url = serviceUrl.value
  probe.run('kkfileview', url, () => probeFromBrowser(url))
}

const autoProbe = () => {
  const url = serviceUrl.value
  if (url && !isKkFileViewUrlInvalid(url)) {
    probe.ensure('kkfileview', url, () => probeFromBrowser(url))
  }
}

onMounted(autoProbe)

const isMixedContentRisk = computed(
  () =>
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    (config.value.kkFileViewUrl || '').trim().toLowerCase().startsWith('http://')
)

const focusAddress = async () => {
  await nextTick()
  addressInputRef.value?.$el.scrollIntoView({ block: 'center' })
  addressInputRef.value?.focus()
}

const insertWatermarkVariable = async (token: string) => {
  const textarea = watermarkInputRef.value?.textarea
  if (!textarea) return
  const { selectionStart, selectionEnd } = textarea
  const text = config.value.kkFileViewWatermarkText || ''
  config.value.kkFileViewWatermarkText =
    text.slice(0, selectionStart) + token + text.slice(selectionEnd)
  await nextTick()
  textarea.focus()
  const cursor = selectionStart + token.length
  textarea.setSelectionRange(cursor, cursor)
}

watch(config, () => {
  addressChecked.value = false
  autoProbe()
})
</script>
