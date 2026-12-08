<template>
  <div>
    <AdminSettingGroup
      id="site-setting-network"
      variant="card"
      hue="teal"
      :icon="ServerStackIcon"
      title="服务地址"
      description="决定直链、短链、分享、WebDAV、OnlyOffice 回调与登录跳转使用的访问地址。"
    >
      <template #action>
        <ZStatusBadge size="sm" :type="overallBadgeType" dot>
          {{ diagnostics.overallLabel }}
        </ZStatusBadge>
        <el-button link type="primary" size="small" @click="openDiagnosticsDialog('nginx')">
          Nginx 反代参考
        </el-button>
        <el-button link type="primary" size="small" @click="openDiagnosticsDialog('headers')">
          服务器请求头
        </el-button>
      </template>

      <div class="zf-admin-setting-pad space-y-4">
        <!-- 策略双卡：自动识别 / 手动指定 -->
        <div
          class="grid gap-3 lg:grid-cols-2"
          role="radiogroup"
          :aria-label="diagnostics.isSeparated ? '后端服务地址策略' : '服务地址策略'"
          data-admin-search-field="后端服务地址"
          data-admin-search-keywords="服务地址 强制后端地址 反向代理 自动识别 手动指定"
        >
          <!-- 策略 1：自动识别 -->
          <div
            role="radio"
            tabindex="0"
            :aria-checked="diagnostics.backendMode === 'auto'"
            class="flex cursor-pointer flex-col justify-between gap-3 rounded-zf-lg border p-4 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            :class="
              diagnostics.backendMode === 'auto'
                ? autoCardActiveClass
                : 'border-border-light bg-surface hover:border-border hover:bg-zf-hover'
            "
            @click="selectStrategy('auto')"
            @keydown.enter.prevent="selectStrategy('auto')"
            @keydown.space.prevent="selectStrategy('auto')"
          >
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <span
                  class="text-sm font-semibold"
                  :class="diagnostics.backendMode === 'auto' ? 'text-zp' : 'text-primary'"
                >
                  自动识别
                </span>
                <ZStatusBadge size="sm" type="success">推荐</ZStatusBadge>
              </div>
              <p class="text-xs leading-5 text-secondary">
                根据当前访问自动适配，支持多域名同时访问。
              </p>
            </div>

            <div data-testid="admin-backend-address-auto">
              <div
                v-if="diagnostics.overallStatus === 'loading'"
                class="border-t border-border-light pt-2.5 text-xs text-secondary"
              >
                正在探测后端识别地址…
              </div>

              <div
                v-else-if="diagnostics.proxyIssue?.id === 'probe-failed'"
                class="border-t border-warning/30 pt-2.5 text-xs text-warning"
              >
                探测接口请求失败，无法验证反代头
              </div>

              <div
                v-else-if="diagnostics.proxyConsistent"
                class="flex items-center justify-between gap-2 border-t border-border-light pt-2.5 text-xs"
                @click.stop
              >
                <div class="flex min-w-0 items-center gap-2">
                  <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-success" aria-hidden="true" />
                  <code class="min-w-0 select-all truncate font-mono font-medium text-primary">
                    {{ normalizeBaseUrl(serverAddress) || diagnostics.frontDetectServerAddress }}
                  </code>
                </div>
                <ZCopyButton
                  v-if="normalizeBaseUrl(serverAddress) || diagnostics.frontDetectServerAddress"
                  :text="normalizeBaseUrl(serverAddress) || diagnostics.frontDetectServerAddress"
                  label="服务地址"
                />
              </div>

              <div
                v-else-if="diagnostics.proxyComparison"
                class="space-y-2 rounded-zf-md border border-warning/35 bg-warning-soft p-2.5 text-xs"
                @click.stop
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium text-warning">
                    反代缺少 {{ diagnostics.proxyComparison.missingHeaders.join(' / ') }}
                  </span>
                  <button
                    type="button"
                    class="shrink-0 font-medium text-zp hover:underline"
                    @click="openDiagnosticsDialog('nginx')"
                  >
                    怎么修
                  </button>
                </div>
                <div class="space-y-1 font-mono text-[11px]">
                  <div class="flex items-center gap-2">
                    <span class="w-12 shrink-0 font-sans text-secondary">当前访问</span>
                    <span class="min-w-0 truncate text-primary">
                      <span
                        v-for="(seg, idx) in diagnostics.proxyComparison.expectedSegments"
                        :key="`se-${idx}`"
                        :class="
                          seg.diff
                            ? 'rounded-zf-sm bg-success-soft px-0.5 font-semibold text-success'
                            : ''
                        "
                        >{{ seg.text }}</span
                      >
                    </span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="w-12 shrink-0 font-sans text-secondary">后端收到</span>
                    <span class="min-w-0 truncate text-primary">
                      <span
                        v-for="(seg, idx) in diagnostics.proxyComparison.actualSegments"
                        :key="`sa-${idx}`"
                        :class="
                          seg.diff
                            ? 'rounded-zf-sm bg-danger-soft px-0.5 font-semibold text-danger'
                            : ''
                        "
                        >{{ seg.text }}</span
                      >
                    </span>
                  </div>
                </div>
                <div v-if="diagnostics.backendMode === 'auto'" class="pt-0.5">
                  <button
                    type="button"
                    class="text-xs font-medium text-zp hover:underline"
                    @click="handleAction('apply-backend-manual')"
                  >
                    无法改反代？切换右侧手动指定 →
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 策略 2：手动指定 -->
          <div
            role="radio"
            tabindex="0"
            :aria-checked="diagnostics.backendMode === 'manual'"
            class="flex cursor-pointer flex-col justify-between gap-3 rounded-zf-lg border p-4 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            :class="
              diagnostics.backendMode === 'manual'
                ? manualCardActiveClass
                : 'border-border-light bg-surface hover:border-border hover:bg-zf-hover'
            "
            @click="selectStrategy('manual')"
            @keydown.enter.prevent="selectStrategy('manual')"
            @keydown.space.prevent="selectStrategy('manual')"
          >
            <div class="space-y-1">
              <div class="flex items-center gap-2">
                <span
                  class="text-sm font-semibold"
                  :class="diagnostics.backendMode === 'manual' ? 'text-zp' : 'text-primary'"
                >
                  手动指定
                </span>
                <ZStatusBadge
                  v-if="
                    diagnostics.backendMode === 'manual' &&
                    !diagnostics.proxyConsistent &&
                    diagnostics.backendIssues.length === 0
                  "
                  size="sm"
                  type="primary"
                >
                  已兜底生效
                </ZStatusBadge>
              </div>
              <p class="text-xs leading-5 text-secondary">
                仅反代无法透传或需统一域名时使用，常规环境不建议开启。
              </p>
            </div>

            <div @click.stop>
              <div v-if="diagnostics.backendMode === 'manual'" class="space-y-2">
                <el-input
                  v-model="config.forceBackendAddress"
                  placeholder="例如：https://pan.example.com"
                  clearable
                  aria-label="手动指定服务地址"
                >
                  <template #prefix>
                    <LinkIcon class="h-4 w-4 text-placeholder" aria-hidden="true" />
                  </template>
                </el-input>

                <div
                  v-for="issue in diagnostics.backendIssues"
                  :key="issue.id"
                  class="flex flex-wrap items-center justify-between gap-2 rounded-zf-md border px-2.5 py-1.5 text-xs"
                  :class="
                    issue.severity === 'danger'
                      ? 'border-danger/30 bg-danger-soft text-danger'
                      : issue.severity === 'warning'
                        ? 'border-warning/35 bg-warning-soft text-warning'
                        : 'border-border-light bg-zf-tile text-secondary'
                  "
                  role="alert"
                >
                  <span>{{ issue.title }}</span>
                  <button
                    v-if="issue.primaryAction"
                    type="button"
                    class="shrink-0 font-medium underline"
                    @click="handleAction(issue.primaryAction.id)"
                  >
                    {{ issue.primaryAction.label }}
                  </button>
                </div>

                <div
                  v-if="
                    diagnostics.backendIssues.length === 0 &&
                    diagnostics.frontDetectServerAddress &&
                    normalizeBaseUrl(config.forceBackendAddress) !==
                      diagnostics.frontDetectServerAddress
                  "
                  class="flex flex-wrap items-center gap-x-2 text-xs text-secondary"
                >
                  <span>当前访问：</span>
                  <code class="font-mono text-regular">{{
                    diagnostics.frontDetectServerAddress
                  }}</code>
                  <button
                    type="button"
                    class="font-medium text-zp hover:underline"
                    @click="handleAction('apply-backend-manual')"
                  >
                    填入
                  </button>
                </div>
              </div>

              <div v-else class="border-t border-border-light pt-2.5 text-xs text-placeholder">
                点击此卡片可手动填写固定地址
              </div>
            </div>
          </div>
        </div>

        <!-- 分离部署：前端页面地址（桌面端左右双列对齐上方卡片） -->
        <div
          v-if="diagnostics.isSeparated"
          class="rounded-zf-lg border p-4"
          :class="frontCardBorderClass"
          data-admin-search-field="前端页面地址"
          data-admin-search-keywords="站点域名 frontDomain 前端域名 Passkey SSO"
        >
          <div class="grid gap-3 lg:grid-cols-2 lg:items-start">
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <label for="frontDomain" class="text-sm font-semibold text-primary">
                  前端页面地址
                </label>
                <ZStatusBadge size="sm" :type="frontBadgeType" dot>{{
                  frontBadgeLabel
                }}</ZStatusBadge>
              </div>
              <p class="text-xs leading-5 text-secondary">
                用于 SSO 登录后跳回、Passkey 域名校验与错误页跳转。
              </p>
            </div>

            <div class="min-w-0 space-y-2">
              <div class="flex flex-wrap items-center gap-2">
                <el-form-item
                  prop="frontDomain"
                  label=""
                  class="mb-0 min-w-[min(14rem,100%)] flex-1"
                >
                  <el-input
                    id="frontDomain"
                    v-model="config.frontDomain"
                    placeholder="例如：https://pan.example.com"
                    clearable
                  >
                    <template #prefix>
                      <GlobeAltIcon class="h-4 w-4 text-placeholder" aria-hidden="true" />
                    </template>
                  </el-input>
                </el-form-item>
                <el-button
                  v-if="frontOrigin && normalizeBaseUrl(config.frontDomain) !== frontOrigin"
                  size="default"
                  type="primary"
                  plain
                  class="shrink-0"
                  @click="handleAction('apply-front-origin')"
                >
                  填入当前域名
                </el-button>
              </div>

              <div
                v-for="issue in diagnostics.frontendIssues"
                :key="issue.id"
                class="flex flex-wrap items-center justify-between gap-2 rounded-zf-md border px-3 py-1.5 text-xs"
                :class="
                  issue.severity === 'danger'
                    ? 'border-danger/30 bg-danger-soft text-danger'
                    : 'border-warning/35 bg-warning-soft text-warning'
                "
                role="alert"
              >
                <span>{{ issue.description }}</span>
                <button
                  v-if="issue.primaryAction"
                  type="button"
                  class="shrink-0 font-medium underline"
                  @click="handleAction(issue.primaryAction.id)"
                >
                  {{ issue.primaryAction.label }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 合并部署存在残留前端域名时显示清理条 -->
        <div
          v-else-if="config.frontDomain"
          class="flex flex-wrap items-center justify-between gap-3 rounded-zf-lg border border-warning/35 bg-warning-soft px-3.5 py-2.5 text-xs"
        >
          <div class="min-w-0 flex-1 text-regular">
            <span class="font-medium text-warning">合并部署无需前端地址：</span>
            建议清空残留值 <code class="code mx-0.5 font-mono">{{ config.frontDomain }}</code
            >。
          </div>
          <el-button
            size="small"
            type="warning"
            plain
            class="shrink-0"
            @click="handleAction('clear-front-domain')"
          >
            一键清空
          </el-button>
        </div>

        <!-- 合并部署正常态极简脚注 -->
        <p v-else class="text-xs text-placeholder">
          前后端合并部署，所有链接与登录跳转共用上方地址。
        </p>
      </div>
    </AdminSettingGroup>

    <NetworkHeadersDialog
      v-model="headersDialogVisible"
      :diagnostics="diagnostics"
      :server-headers="serverHeaders"
      :initial-tab="headersDialogTab"
    />
  </div>
</template>

<script setup lang="ts">
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import ZCopyButton from '~/components/ZCopyButton.vue'
import NetworkHeadersDialog from './NetworkHeadersDialog.vue'
import type { SiteConfigVO } from '~/types/admin-setting'
import useGlobalConfigStore from '~/stores/global-config'
import ServerStackIcon from '~icons/heroicons/server-stack'
import LinkIcon from '~icons/heroicons/link'
import GlobeAltIcon from '~icons/heroicons/globe-alt'
import {
  analyzeNetworkAddress,
  normalizeBaseUrl,
  parseHttpUrl,
  type NetworkActionId,
} from '../network-address'

const props = withDefaults(
  defineProps<{
    config: SiteConfigVO
    serverAddress: string
    serverHeaders: string
    frontDetectServerAddress: string
    probeState?: 'ready' | 'loading' | 'failed'
  }>(),
  {
    probeState: 'ready',
  }
)

const emit = defineEmits<{
  (e: 'update:config', val: SiteConfigVO): void
}>()

const toast = useToast()
const globalConfigStore = useGlobalConfigStore()

const config = computed({
  get: () => props.config,
  set: (val) => emit('update:config', val),
})

const headersDialogVisible = ref(false)
const headersDialogTab = ref<'headers' | 'nginx'>('headers')

const frontOrigin = computed(() => (typeof window !== 'undefined' ? window.location.origin : ''))

const diagnostics = computed(() =>
  analyzeNetworkAddress({
    forceBackendAddress: config.value.forceBackendAddress || '',
    frontDomain: config.value.frontDomain || '',
    baseUrl: globalConfigStore.zfileConfig.baseUrl || '',
    frontOrigin: frontOrigin.value,
    serverAddress: props.serverAddress,
    serverHeaders: props.serverHeaders,
    probeState: props.probeState,
  })
)

const openDiagnosticsDialog = (tab: 'headers' | 'nginx') => {
  headersDialogTab.value = tab
  headersDialogVisible.value = true
}

const selectStrategy = (mode: 'auto' | 'manual') => {
  if (diagnostics.value.backendMode === mode) return
  if (mode === 'auto') {
    config.value.forceBackendAddress = ''
  } else if (!config.value.forceBackendAddress) {
    config.value.forceBackendAddress =
      diagnostics.value.frontDetectServerAddress || props.frontDetectServerAddress || ''
  }
}

const handleAction = (actionId: NetworkActionId) => {
  switch (actionId) {
    case 'apply-backend-manual': {
      const target =
        diagnostics.value.frontDetectServerAddress || props.frontDetectServerAddress || ''
      if (target) {
        config.value.forceBackendAddress = target
        toast.success('已切换为手动指定并填入当前访问地址，保存后生效')
      }
      break
    }
    case 'normalize-backend': {
      config.value.forceBackendAddress = normalizeBaseUrl(config.value.forceBackendAddress || '')
      break
    }
    case 'switch-backend-auto': {
      config.value.forceBackendAddress = ''
      break
    }
    case 'apply-front-origin': {
      if (frontOrigin.value) {
        config.value.frontDomain = frontOrigin.value
        toast.success('已填入当前浏览器域名，保存后生效')
      }
      break
    }
    case 'clear-front-domain': {
      config.value.frontDomain = ''
      toast.success('已清空残留前端地址，保存后生效')
      break
    }
    case 'normalize-front-domain': {
      const parsed = parseHttpUrl(config.value.frontDomain || '')
      if (parsed.valid) {
        config.value.frontDomain = parsed.origin
      }
      break
    }
    case 'open-headers': {
      openDiagnosticsDialog('headers')
      break
    }
    case 'open-nginx-guide': {
      openDiagnosticsDialog('nginx')
      break
    }
  }
}

const overallBadgeType = computed(() => {
  switch (diagnostics.value.overallStatus) {
    case 'healthy':
      return 'success'
    case 'overridden':
      return 'primary'
    case 'warning':
      return 'warning'
    case 'danger':
      return 'danger'
    default:
      return 'info'
  }
})

const autoCardActiveClass = computed(() => {
  if (!diagnostics.value.proxyConsistent || diagnostics.value.proxyIssue?.id === 'probe-failed') {
    return 'border-warning/50 bg-warning/5'
  }
  return 'border-zp bg-zp/5'
})

const manualCardActiveClass = computed(() => {
  if (diagnostics.value.backendIssues.some((i) => i.severity === 'danger')) {
    return 'border-danger/50 bg-danger/5'
  }
  return 'border-zp bg-zp/5'
})

const frontCardBorderClass = computed(() => {
  if (diagnostics.value.frontendIssues.some((i) => i.severity === 'danger')) {
    return 'border-danger/40 bg-danger/5'
  }
  if (diagnostics.value.frontendIssues.some((i) => i.severity === 'warning')) {
    return 'border-warning/45 bg-warning/5'
  }
  return 'border-border-light bg-surface'
})

const frontBadgeType = computed(() => {
  if (diagnostics.value.frontendIssues.some((i) => i.severity === 'danger')) return 'danger'
  if (diagnostics.value.frontendIssues.some((i) => i.severity === 'warning')) return 'warning'
  return 'success'
})

const frontBadgeLabel = computed(() => {
  if (frontBadgeType.value === 'danger') return '格式错误'
  if (!config.value.frontDomain) return '待填写'
  if (frontBadgeType.value === 'warning') return '与当前域名不一致'
  return '已对齐'
})
</script>
