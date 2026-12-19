<template>
  <AdminSettingGroup
    id="access-setting-client-ip"
    variant="card"
    :hue="ACCESS_SECTION_HUES['access-setting-client-ip']"
    :icon="GlobeAltIcon"
    title="客户端 IP 识别"
    :changed-count="changes.sectionChanged('access-setting-client-ip')"
  >
    <AdminSettingRow title="识别结果" control-width="auto">
      <div class="flex items-center gap-x-4">
        <el-button
          link
          type="primary"
          data-testid="admin-client-ip-open-setup"
          @click="setupVisible = true"
        >
          按部署方式设置
        </el-button>
        <el-button
          link
          :loading="loading"
          data-testid="admin-client-ip-refresh"
          @click="emitRefresh"
        >
          重新检测
        </el-button>
      </div>
      <template #sub>
        <div v-loading="loading" class="space-y-3" :aria-busy="loading">
          <ol
            class="grid gap-2 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-stretch"
            aria-label="客户端 IP 识别链路"
            data-testid="admin-client-ip-chain"
          >
            <template v-for="(node, index) in chainNodes" :key="node.key">
              <li
                v-if="index > 0"
                class="flex items-center justify-center text-placeholder"
                aria-hidden="true"
              >
                <ArrowRightIcon class="h-4 w-4 rotate-90 lg:rotate-0" />
              </li>
              <li
                class="min-w-0 rounded-zf-lg border px-3.5 py-3"
                :class="CHAIN_TONE_CLASS[node.tone]"
                :data-testid="`admin-client-ip-node-${node.key}`"
              >
                <div class="flex flex-wrap items-center gap-1.5 text-xs text-secondary">
                  {{ node.label }}
                  <ZStatusBadge v-if="node.badge" :type="node.badge.type" size="sm">
                    {{ node.badge.text }}
                  </ZStatusBadge>
                </div>
                <p
                  class="mt-1 select-all break-all font-mono text-sm font-semibold"
                  :class="node.tone === 'success' ? 'text-success' : 'text-primary'"
                  :data-testid="node.key === 'result' ? 'admin-client-ip-result' : undefined"
                >
                  {{ node.value }}
                </p>
                <p
                  v-if="node.extra"
                  class="truncate font-mono text-xs text-regular"
                  :title="node.extra"
                >
                  {{ node.extra }}
                </p>
                <p class="mt-0.5 text-xs text-secondary">
                  <template v-if="node.source">
                    取自 <code class="code font-mono">{{ node.source }}</code>
                    <template v-if="node.note"> · </template>
                  </template>
                  {{ node.note }}
                </p>
                <ul
                  v-if="node.key === 'peer' && inspection?.headers.length"
                  class="mt-2 space-y-0.5 border-t border-dashed border-border-light pt-2"
                  aria-label="收到的转发请求头"
                  data-testid="admin-client-ip-headers"
                >
                  <li
                    v-for="hdr in shownHeaders"
                    :key="hdr.headerName"
                    class="grid grid-cols-[0.875rem_auto_minmax(0,1fr)] items-center gap-1.5 text-xs"
                    :title="`${hdr.headerName}: ${hdr.clientIp || '无有效 IP'}`"
                  >
                    <CheckIcon
                      v-if="isAdopted(hdr)"
                      class="h-3.5 w-3.5 text-success"
                      role="img"
                      aria-label="已采用"
                    />
                    <span v-else></span>
                    <span :class="isAdopted(hdr) ? 'font-semibold text-success' : 'text-secondary'">
                      {{ hdr.headerName }}
                    </span>
                    <code
                      class="truncate font-mono"
                      :class="hdr.clientIp ? 'text-primary' : 'text-placeholder'"
                    >
                      {{ hdr.clientIp || '无有效 IP' }}
                    </code>
                  </li>
                  <li
                    v-if="hiddenHeaders.length"
                    class="text-xs"
                    :class="{ 'pl-5': shownHeaders.length }"
                  >
                    <el-tooltip placement="bottom-start">
                      <template #content>
                        <ul class="space-y-0.5" data-testid="admin-client-ip-headers-more">
                          <li
                            v-for="hdr in hiddenHeaders"
                            :key="hdr.headerName"
                            class="flex gap-3 font-mono"
                          >
                            <span>{{ hdr.headerName }}</span>
                            <span :class="{ 'opacity-60': !hdr.present }">
                              {{ hdr.present ? hdr.clientIp || '无有效 IP' : '未收到' }}
                            </span>
                          </li>
                        </ul>
                      </template>
                      <span
                        tabindex="0"
                        class="cursor-help border-b border-dashed border-border-dark text-secondary"
                      >
                        {{ moreHeadersLabel }}
                      </span>
                    </el-tooltip>
                  </li>
                </ul>
              </li>
            </template>
          </ol>

          <ZInfoCard
            v-if="verdict"
            :type="verdict.type"
            size="sm"
            :title="verdict.title"
            data-testid="admin-client-ip-warning"
          >
            <p>{{ verdict.message }}</p>
            <div v-if="verdict.setup || verdict.trustPeer" class="mt-1 flex flex-wrap gap-x-4">
              <el-button
                v-if="verdict.setup"
                link
                type="primary"
                data-testid="admin-client-ip-verdict-setup"
                @click="setupVisible = true"
              >
                按部署方式设置
              </el-button>
              <el-button
                v-if="verdict.trustPeer"
                link
                type="primary"
                :disabled="isCurrentProxyListed"
                data-testid="admin-client-ip-trust-peer"
                @click="trustCurrentProxy"
              >
                {{
                  isCurrentProxyListed
                    ? '已在配置中'
                    : `将 ${inspection?.remoteAddress} 加入可信代理`
                }}
              </el-button>
            </div>
          </ZInfoCard>
        </div>
      </template>
    </AdminSettingRow>

    <div class="zf-admin-setting-pad">
      <AdminSettingFieldRow>
        <AdminSettingField
          label="读取的请求头"
          :label-for="`${formId}-headers`"
          data-admin-search-keywords="转发规则"
          v-bind="changes.rowBinding('clientHeaders')"
        >
          <template #action
            ><RulePresetDropdown
              :presets="headerPresets"
              :current="config.customClientIpHeaders"
              mode="replace"
              text="快速填入"
              test-id="admin-client-ip-header-presets"
              @apply="fillHeaders"
          /></template>
          <el-input
            :id="`${formId}-headers`"
            v-model="config.customClientIpHeaders"
            type="textarea"
            :rows="5"
            class="font-mono"
            placeholder="X-Forwarded-For&#10;X-Real-IP"
            :aria-describedby="`${formId}-headers-help`"
          />
          <template #hint
            ><span :id="`${formId}-headers-help`"
              >每行一个，按顺序取第一个有效 IP。CF-Connecting-IP 等仅在 CDN 直连 ZFile
              时使用。</span
            ></template
          >
        </AdminSettingField>
        <AdminSettingField
          label="信任的代理来源"
          :label-for="`${formId}-trusted`"
          data-admin-search-keywords="转发规则"
          v-bind="changes.rowBinding('trustedProxies')"
        >
          <template #action
            ><RulePresetDropdown
              :presets="trustedPresets"
              :current="config.trustedProxyCidrs"
              test-id="admin-client-ip-trusted-presets"
              @apply="appendTrustedProxyRules"
          /></template>
          <el-input
            :id="`${formId}-trusted`"
            v-model="config.trustedProxyCidrs"
            type="textarea"
            :rows="5"
            class="font-mono"
            placeholder="127.0.0.1/32&#10;10.0.0.0/8&#10;192.168.1.0/24"
            :aria-describedby="`${formId}-trusted-help`"
          />
          <template #hint
            ><span :id="`${formId}-trusted-help`"
              >每行一个 IP 或 CIDR 网段。只采用可信代理转发的请求头。</span
            ></template
          >
        </AdminSettingField>
      </AdminSettingFieldRow>
    </div>

    <ClientIpSetupDialog
      v-model:visible="setupVisible"
      :presets="presets"
      :public-ips="publicIps"
      @apply="applySetup"
    />
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import ArrowRightIcon from '~icons/heroicons/arrow-right'
import CheckIcon from '~icons/heroicons/check'
import GlobeAltIcon from '~icons/heroicons/globe-alt'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingField from '~/components/admin/shared/AdminSettingField.vue'
import AdminSettingFieldRow from '~/components/admin/shared/AdminSettingFieldRow.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import { ACCESS_SECTION_HUES, useAccessFieldChanges } from '../access-fields'
import { IP_SCOPE_LABEL, TRUST_ALL_PROXY_RULES, ipScope, splitLines } from '../client-ip'
import ClientIpSetupDialog from './ClientIpSetupDialog.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import usePublicIpReference from '~/composables/admin/usePublicIpReference'
import RulePresetDropdown, { type RulePreset } from './RulePresetDropdown.vue'
import type { ClientIpHeaderInspection, ClientIpInspection } from '~/api/admin/admin-setting'
import type { ClientIpPresetsVO } from '~/types/admin-setting'

export interface ProxyConfigModel {
  customClientIpHeaders: string
  trustedProxyCidrs: string
}

type ChainTone = 'neutral' | 'success' | 'warning'
type BadgeType = 'success' | 'warning' | 'neutral'

const MAX_SHOWN_HEADERS = 3

const CHAIN_TONE_CLASS: Record<ChainTone, string> = {
  neutral: 'border-border-light bg-surface',
  success: 'border-success/30 bg-success-soft',
  warning: 'border-warning/40 bg-warning-soft',
}

const config = defineModel<ProxyConfigModel>('config', { required: true })
const formId = useId()
const changes = useAccessFieldChanges()
const setupVisible = ref(false)
const { publicIpReferences, publicIpLoading, refreshPublicIps } = usePublicIpReference()

const props = defineProps<{
  presets: ClientIpPresetsVO
  inspection: ClientIpInspection | null
  loading: boolean
  errorMsg: string
}>()

const emit = defineEmits<{
  (e: 'refresh'): void
}>()

const emitRefresh = () => {
  emit('refresh')
  void refreshPublicIps()
}

const publicIps = computed(() => publicIpReferences.value.map((reference) => reference.ip))

const trustedProxyRules = computed(() => splitLines(config.value.trustedProxyCidrs))
const hasTrustedProxyRules = computed(() => trustedProxyRules.value.length > 0)
const hasTrustAllProxyRule = computed(() =>
  trustedProxyRules.value.some((rule) => TRUST_ALL_PROXY_RULES.has(rule))
)
const isCurrentProxyListed = computed(() => {
  const ip = props.inspection?.remoteAddress
  return Boolean(
    ip &&
    trustedProxyRules.value.some(
      (rule) => rule === ip || rule === `${ip}/${ip.includes(':') ? 128 : 32}`
    )
  )
})

const receivedHeaders = computed(
  () => props.inspection?.headers.filter((header) => header.present) ?? []
)
const shownHeaders = computed(() => receivedHeaders.value.slice(0, MAX_SHOWN_HEADERS))
const hiddenHeaders = computed(() => {
  const shown = new Set(shownHeaders.value)
  return props.inspection?.headers.filter((header) => !shown.has(header)) ?? []
})
const moreHeadersLabel = computed(() => {
  const count = hiddenHeaders.value.length
  return shownHeaders.value.length ? `更多 ${count} 项` : `已配置的 ${count} 项均未收到`
})

const isAdopted = (header: ClientIpHeaderInspection) =>
  header.selected && Boolean(props.inspection?.trustedProxy)

const clientIpMatchesPublic = computed(() => {
  const clientIp = props.inspection?.clientIp
  return Boolean(clientIp && publicIps.value.includes(clientIp))
})

const chainNodes = computed(() => {
  const inspection = props.inspection
  const remote = inspection?.remoteAddress
  const clientIp = inspection?.clientIp
  const adopted = receivedHeaders.value.find(isAdopted)

  let peerBadge: { type: BadgeType; text: string } | undefined
  if (remote) {
    if (hasTrustAllProxyRule.value) peerBadge = { type: 'warning', text: '信任所有来源' }
    else if (inspection?.trustedProxy) peerBadge = { type: 'success', text: '可信代理' }
    else if (hasTrustedProxyRules.value) peerBadge = { type: 'warning', text: '不在可信列表' }
    else peerBadge = { type: 'neutral', text: '未配置可信代理' }
  }
  const peerNote = IP_SCOPE_LABEL[ipScope(remote)]

  let resultTone: ChainTone = 'neutral'
  let resultNote = ''
  if (!clientIp) {
    resultNote = '请检查连接地址与代理配置'
  } else if (clientIpMatchesPublic.value) {
    resultTone = 'success'
    resultNote = '与浏览器出口 IP 一致'
  } else if (publicIps.value.length) {
    const scope = ipScope(clientIp)
    if (scope === 'private' || scope === 'loopback') {
      resultNote =
        scope === 'loopback'
          ? '本机地址，前面有代理时说明访客 IP 没有传过来'
          : '内网地址，通过内网访问时属正常'
    } else {
      resultTone = 'warning'
      resultNote = '与浏览器出口 IP 不一致'
    }
  }
  if (clientIp && !adopted && !resultNote) resultNote = '使用连接 IP'

  const pending = props.loading ? '检测中…' : '未识别'
  return [
    {
      key: 'browser',
      label: '访客浏览器',
      value: publicIps.value[0] || (publicIpLoading.value ? '查询中…' : '未能获取'),
      extra: publicIps.value[1],
      note: '浏览器出口 IP，来自 ip.sb',
      source: undefined,
      tone: 'neutral' as ChainTone,
      badge: undefined,
    },
    {
      key: 'peer',
      label: '上一级连接',
      value: remote || pending,
      note: peerNote || '直接连到 ZFile 的地址',
      source: undefined,
      tone: 'neutral' as ChainTone,
      badge: peerBadge,
    },
    {
      key: 'result',
      label: 'ZFile 识别为',
      value: clientIp || pending,
      note: resultNote,
      source: clientIp ? adopted?.headerName : undefined,
      tone: resultTone,
      badge: undefined,
    },
  ]
})

const verdict = computed<{
  type: 'warning' | 'danger'
  title: string
  message: string
  setup?: boolean
  trustPeer?: boolean
} | null>(() => {
  if (props.errorMsg) {
    return {
      type: 'danger',
      title: props.errorMsg,
      message: '可点击「重新检测」重试。',
    }
  }
  const inspection = props.inspection
  if (!inspection) return null
  if (hasTrustAllProxyRule.value) {
    return {
      type: 'warning',
      title: `${clientIpMatchesPublic.value ? '识别结果目前正确，但' : ''}信任了所有来源（0.0.0.0/0）`,
      message:
        '任何人都能在请求头里填写任意 IP 冒充访客，IP 黑名单、登录失败锁定和接口限流都可能被绕过。',
      setup: true,
    }
  }
  if (!inspection.trustedProxy && inspection.forwardedAddress) {
    return {
      type: 'warning',
      title: `上一级 ${inspection.remoteAddress ?? ''} 不在可信列表，请求头里的访客 IP 未被采用`,
      message: '如果它是你的反向代理或 CDN，请按部署方式设置，或直接把它加入可信代理。',
      setup: true,
      trustPeer: Boolean(inspection.remoteAddress),
    }
  }
  if (inspection.trustedProxy && !inspection.matchedHeader && inspection.headers.length) {
    return {
      type: 'warning',
      title: '上一级是可信代理，但没有带来配置的请求头',
      message: '请检查反向代理是否传递了 X-Forwarded-For 等请求头，或调整下方读取的请求头。',
      setup: true,
    }
  }
  const clientIp = inspection.clientIp
  if (
    clientIp &&
    publicIps.value.length &&
    !clientIpMatchesPublic.value &&
    ipScope(clientIp) === 'public'
  ) {
    return {
      type: 'warning',
      title: '识别结果与浏览器出口 IP 不一致',
      message: `ZFile 识别为 ${clientIp}，浏览器出口 IP 是 ${publicIps.value.join(' / ')}。可能还隔着一层未信任的代理，也可能是 ip.sb 走了不同的网络出口。`,
      setup: true,
    }
  }
  return null
})

const toast = useToast()
const headerPresets = computed<RulePreset[]>(() => [
  { key: 'recommended', label: '推荐请求头', rules: props.presets.recommendedClientIpHeaders },
])

const trustedPresets = computed<RulePreset[]>(() => [
  { key: 'private', label: '内网网段', rules: props.presets.recommendedTrustedProxyCidrs },
  { key: 'cloudflare', label: 'Cloudflare 网段', rules: props.presets.cloudflareTrustedProxyCidrs },
])

const fillHeaders = (rules: string) => {
  config.value.customClientIpHeaders = rules
  console.log('[ProxyInspection] 已填入推荐请求头')
}

const applySetup = (next: ProxyConfigModel) => {
  config.value.customClientIpHeaders = next.customClientIpHeaders
  config.value.trustedProxyCidrs = next.trustedProxyCidrs
  toast.success('已填入配置，确认识别结果后保存生效')
  console.log('[ProxyInspection] 已按部署方式填入客户端 IP 识别配置')
}

const appendTrustedProxyRules = (rules: string) => {
  const entries = new Set(trustedProxyRules.value)
  splitLines(rules).forEach((rule) => entries.add(rule))
  config.value.trustedProxyCidrs = Array.from(entries).join('\n')
  console.log('[ProxyInspection] 已追加可信代理规则')
}

const trustCurrentProxy = () => {
  const ip = props.inspection?.remoteAddress
  if (ip) appendTrustedProxyRules(ip)
}
</script>
