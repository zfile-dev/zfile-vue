<template>
  <ZDialog
    v-model="visible"
    title="按部署方式设置"
    subtitle="选择访客到达 ZFile 的方式，自动填好推荐配置。"
    :icon="GlobeAltIcon"
    size="lg"
    dialog-class="zf-dialog-max-h-90 zf-dialog-body-scroll"
    top="5vh"
    append-to-body
    data-testid="admin-client-ip-setup-dialog"
    @open="handleOpen"
  >
    <div class="space-y-4">
      <p
        v-loading="detecting"
        class="min-h-10 rounded-zf-lg bg-zf-tile px-3.5 py-2.5 text-sm text-regular"
        data-testid="admin-client-ip-setup-detected"
      >
        <template v-if="detection?.remoteAddress">
          当前请求的连接来自 <code class="code font-mono">{{ detection.remoteAddress }}</code
          >{{ remoteScope ? `（${remoteScope}）` : '' }}，{{
            forwardedHeader ? '带有 ' : '没有带转发请求头。'
          }}<code v-if="forwardedHeader" class="code font-mono">{{
            forwardedHeader.headerName
          }}</code
          ><template v-if="forwardedHeader">。</template>
        </template>
        <template v-else-if="!detecting">未能检测当前请求，请按实际部署方式选择。</template>
      </p>

      <div class="space-y-2.5">
        <p class="text-sm font-semibold text-primary">访客是怎么到达 ZFile 的？</p>
        <AdminRadioCardGroup
          :model-value="mode"
          :options="modeOptions"
          label="部署方式"
          class="grid-cols-1 gap-2 sm:grid-cols-2"
          card-class="gap-1 rounded-zf-lg px-3.5 py-3"
          test-id-prefix="admin-client-ip-setup-mode"
          @update:model-value="chooseMode"
        >
          <template #badge="{ option }">
            <ZStatusBadge v-if="option.value === recommendedMode" type="primary" size="sm">
              根据检测推荐
            </ZStatusBadge>
          </template>
        </AdminRadioCardGroup>
      </div>

      <div class="space-y-2.5">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span class="text-sm font-semibold text-primary">
            {{ edited ? '配置' : '推荐配置' }}
          </span>
          <ZStatusBadge v-if="edited" type="warning" size="sm">已修改</ZStatusBadge>
          <el-button
            v-if="edited"
            link
            type="primary"
            class="ml-auto"
            data-testid="admin-client-ip-setup-reset"
            @click="fillMode(mode)"
          >
            恢复推荐值
          </el-button>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label :for="`${formId}-headers`" class="zf-dialog-form__label">
              读取的请求头
              <span class="font-normal text-secondary">一行一个，按顺序取第一个</span>
            </label>
            <el-input
              :id="`${formId}-headers`"
              v-model="draft.customClientIpHeaders"
              type="textarea"
              :rows="3"
              class="font-mono"
              placeholder="留空则不读取请求头"
              data-testid="admin-client-ip-setup-headers"
            />
          </div>
          <div>
            <label :for="`${formId}-trusted`" class="zf-dialog-form__label">
              信任的代理来源
              <span class="font-normal text-secondary">IP 或 CIDR，一行一个</span>
            </label>
            <el-input
              :id="`${formId}-trusted`"
              v-model="draft.trustedProxyCidrs"
              type="textarea"
              :rows="3"
              class="font-mono"
              placeholder="留空则不信任任何代理"
              data-testid="admin-client-ip-setup-trusted"
            />
          </div>
        </div>
      </div>

      <div aria-live="polite" data-testid="admin-client-ip-setup-preview">
        <p v-if="previewLoading" class="text-sm text-secondary">正在预览识别结果…</p>
        <ZInfoCard v-else-if="previewError" type="danger" size="sm">
          {{ previewError }}
        </ZInfoCard>
        <ZInfoCard
          v-else-if="previewSummary"
          :type="previewSummary.tone"
          size="sm"
          aria-role="status"
          :title="previewSummary.title"
        >
          <p>{{ previewSummary.message }}</p>
          <p v-if="previewSummary.trustAll">
            包含 0.0.0.0/0 或 ::/0，等于信任所有来源，任何人都能伪造访客 IP。
          </p>
        </ZInfoCard>
      </div>
    </div>

    <template #footer>
      <div class="flex w-full flex-wrap items-center justify-end gap-2">
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" data-testid="admin-client-ip-setup-apply" @click="apply">
          {{ edited ? '应用此配置' : '应用推荐配置' }}
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import GlobeAltIcon from '~icons/heroicons/globe-alt'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import AdminRadioCardGroup from '~/components/admin/shared/AdminRadioCardGroup.vue'
import { inspectClientIpReq, type ClientIpInspection } from '~/api/admin/admin-setting'
import type { ClientIpPresetsVO } from '~/types/admin-setting'
import type { ProxyConfigModel } from './ProxyInspectionSection.vue'
import {
  CDN_CLIENT_IP_HEADERS,
  IP_SCOPE_LABEL,
  PROXY_CLIENT_IP_HEADERS,
  TRUST_ALL_PROXY_RULES,
  ipScope,
  ipv4InCidr,
  splitLines,
  type ClientIpDeployMode,
} from '../client-ip'

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  presets: ClientIpPresetsVO
  publicIps: string[]
}>()

const emit = defineEmits<{
  apply: [config: ProxyConfigModel]
}>()

const formId = useId()

const modeOptions = [
  { value: 'direct', title: '直接访问', description: '没有反向代理或 CDN，浏览器直连 ZFile。' },
  {
    value: 'proxy',
    title: '经过反向代理',
    description: 'Nginx、Caddy、宝塔等在本机或内网转发到 ZFile。',
  },
  {
    value: 'cdnProxy',
    title: 'CDN → 反向代理 → ZFile',
    description: '先经过 Cloudflare 等 CDN，再由本机反向代理转发。',
  },
  { value: 'cdn', title: 'CDN 直接回源', description: 'Cloudflare 等 CDN 直接连到 ZFile 端口。' },
] as const satisfies readonly { value: ClientIpDeployMode; title: string; description: string }[]

const modeConfig = (value: ClientIpDeployMode): ProxyConfigModel => {
  switch (value) {
    case 'direct':
      return { customClientIpHeaders: '', trustedProxyCidrs: '' }
    case 'cdn':
      return {
        customClientIpHeaders: CDN_CLIENT_IP_HEADERS,
        trustedProxyCidrs: props.presets.cloudflareTrustedProxyCidrs,
      }
    default:
      return {
        customClientIpHeaders: PROXY_CLIENT_IP_HEADERS,
        trustedProxyCidrs: props.presets.recommendedTrustedProxyCidrs,
      }
  }
}

const detection = ref<ClientIpInspection | null>(null)
const detecting = ref(false)
const mode = ref<ClientIpDeployMode>('proxy')
const draft = reactive<ProxyConfigModel>({ customClientIpHeaders: '', trustedProxyCidrs: '' })

const forwardedHeader = computed(
  () => detection.value?.headers.find((header) => header.present && header.clientIp) ?? null
)

const recommendedMode = computed<ClientIpDeployMode | null>(() => {
  const result = detection.value
  if (!result?.remoteAddress) return null
  const scope = ipScope(result.remoteAddress)
  const hasCfHeader = result.headers.some(
    (header) => header.headerName.toLowerCase() === 'cf-connecting-ip' && header.clientIp
  )
  if (scope === 'public') {
    if (!forwardedHeader.value) return 'direct'
    const fromCloudflare = splitLines(props.presets.cloudflareTrustedProxyCidrs).some((cidr) =>
      ipv4InCidr(result.remoteAddress ?? '', cidr)
    )
    return hasCfHeader && fromCloudflare ? 'cdn' : 'proxy'
  }
  return hasCfHeader ? 'cdnProxy' : 'proxy'
})

const remoteScope = computed(() => IP_SCOPE_LABEL[ipScope(detection.value?.remoteAddress)])

const fillMode = (value: ClientIpDeployMode) => {
  Object.assign(draft, modeConfig(value))
}

const selectMode = (value: ClientIpDeployMode) => {
  mode.value = value
  fillMode(value)
}

let detectRequestId = 0
let modeChosen = false

const chooseMode = (value: ClientIpDeployMode) => {
  modeChosen = true
  selectMode(value)
}

const edited = computed(() => {
  const preset = modeConfig(mode.value)
  return (
    splitLines(draft.customClientIpHeaders).join('\n') !==
      splitLines(preset.customClientIpHeaders).join('\n') ||
    splitLines(draft.trustedProxyCidrs).join('\n') !==
      splitLines(preset.trustedProxyCidrs).join('\n')
  )
})

const handleOpen = async () => {
  const requestId = ++detectRequestId
  modeChosen = false
  detection.value = null
  detecting.value = true
  selectMode('proxy')
  try {
    const response = await inspectClientIpReq({
      customClientIpHeaders: [
        props.presets.recommendedClientIpHeaders,
        PROXY_CLIENT_IP_HEADERS,
        CDN_CLIENT_IP_HEADERS,
      ].join('\n'),
      trustedProxyCidrs: '',
    })
    if (requestId !== detectRequestId) return
    detection.value = response.data
    if (recommendedMode.value && !modeChosen && !edited.value) selectMode(recommendedMode.value)
  } catch (error) {
    console.error('[ClientIpSetup] 检测部署方式失败:', error)
  } finally {
    if (requestId === detectRequestId) detecting.value = false
  }
}

const preview = ref<ClientIpInspection | null>(null)
const previewLoading = ref(false)
const previewError = ref('')
let previewRequestId = 0

const runPreview = useDebounceFn(async (requestId: number) => {
  try {
    const response = await inspectClientIpReq({ ...draft })
    if (requestId === previewRequestId) preview.value = response.data
  } catch (error) {
    if (requestId === previewRequestId) {
      previewError.value = '预览失败，请检查填写的请求头和代理来源格式'
      console.error('[ClientIpSetup] 预览识别结果失败:', error)
    }
  } finally {
    if (requestId === previewRequestId) previewLoading.value = false
  }
}, 300)

watch(
  () => [visible.value, draft.customClientIpHeaders, draft.trustedProxyCidrs],
  () => {
    if (!visible.value) return
    const requestId = ++previewRequestId
    preview.value = null
    previewError.value = ''
    previewLoading.value = true
    void runPreview(requestId)
  }
)

const previewSummary = computed(() => {
  const result = preview.value
  if (!result) return null
  const clientIp = result.clientIp
  const trustAll = splitLines(draft.trustedProxyCidrs).some((rule) =>
    TRUST_ALL_PROXY_RULES.has(rule)
  )

  let source: string
  if (!splitLines(draft.customClientIpHeaders).length) source = '未配置请求头，使用连接 IP'
  else if (!result.trustedProxy)
    source = `上一级 ${result.remoteAddress ?? ''} 不在信任列表，使用连接 IP`
  else if (!result.matchedHeader) source = '上一级没有带来所填的请求头，使用连接 IP'
  else source = `取自 ${result.matchedHeader}`

  if (!clientIp) {
    return {
      tone: 'warning' as const,
      title: '按这个配置，无法识别出有效 IP',
      message: source,
      trustAll,
    }
  }
  const title = `按这个配置，ZFile 会识别为 ${clientIp}`
  const scope = ipScope(clientIp)
  let tone: 'success' | 'info' | 'warning' = 'info'
  let check = ''
  if (props.publicIps.includes(clientIp)) {
    tone = 'success'
    check = '与浏览器出口 IP 一致'
  } else if (scope === 'loopback') {
    tone = 'warning'
    check = '本机地址，前面有代理时说明访客 IP 没有传过来'
  } else if (scope === 'private') {
    check = '内网地址，通过内网访问时属正常'
  } else if (props.publicIps.length) {
    tone = 'warning'
    check = '与浏览器出口 IP 不一致'
  }
  if (trustAll) tone = 'warning'
  return { tone, title, message: [source, check].filter(Boolean).join('，'), trustAll }
})

const apply = () => {
  emit('apply', {
    customClientIpHeaders: splitLines(draft.customClientIpHeaders).join('\n'),
    trustedProxyCidrs: splitLines(draft.trustedProxyCidrs).join('\n'),
  })
  visible.value = false
}

onBeforeUnmount(() => {
  previewRequestId++
})
</script>
