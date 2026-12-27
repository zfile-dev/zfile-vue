<script setup lang="ts">
import { loadMcpWorkspaceReq } from '~/api/admin/admin-mcp'
import type { McpWorkspace, McpKey, McpTab } from '~/types/admin/mcp'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import KeyIcon from '~icons/lucide/key-round'
import AuditIcon from '~icons/lucide/history'
import SettingsIcon from '~icons/lucide/sliders-horizontal'
import GuideIcon from '~icons/lucide/plug'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import McpClientConfig from './McpClientConfig.vue'
import McpKeys from './McpKeys.vue'
import McpKeyPanel from './McpKeyPanel.vue'
import { live, resolveEndpointAddress } from './format'
import { useIntervalFn } from '@vueuse/core'
import useGlobalConfigStore from '~/stores/global-config'

const props = defineProps<{
  admin?: boolean
  dirty?: boolean
  beforeLeave?: () => Promise<boolean>
}>()
const emit = defineEmits<{ loaded: [McpWorkspace]; refreshSettings: [] }>()
const tab = defineModel<McpTab>('tab', { default: 'keys' })
const space = ref<McpWorkspace>()
const loading = ref(false)
const failed = ref(false)
const panel = ref<InstanceType<typeof McpKeyPanel>>()
const keys = ref<InstanceType<typeof McpKeys>>()
const global = useGlobalConfigStore()
const selectedKey = ref<number>()
const now = ref(Date.now())
const tabs = computed(() => [
  { value: 'keys', label: props.admin ? '密钥管理' : '我的密钥', short: '密钥', icon: KeyIcon },
  {
    value: 'audit',
    label: props.admin ? '调用审计' : '调用记录',
    short: props.admin ? '审计' : '记录',
    icon: AuditIcon,
    locked: !space.value?.auditAvailable,
  },
  ...(props.admin
    ? [{ value: 'settings', label: '服务设置', short: '设置', icon: SettingsIcon }]
    : []),
  { value: 'guide', label: '客户端接入', short: '接入', icon: GuideIcon },
])
const count = computed(
  () =>
    space.value?.keys.filter((k) => k.userId === space.value?.actorId && live(k, now.value))
      .length || 0
)
const disabledReason = computed(() => {
  const w = space.value
  if (!w?.enabled) return 'MCP 服务已停用'
  if (props.dirty) return '请先保存或还原服务设置'
  if (!w.tools.length) return '当前没有可用的工具，请检查站点的工具权限'
  if (!props.admin && count.value >= w.limit) return '已达到个人密钥上限，请先撤销不再使用的密钥'
  return ''
})
const needsSetup = computed(() => !space.value?.enabled || !space.value.tools.length)
const emptyState = computed(() => {
  if (!space.value?.enabled)
    return {
      title: 'MCP 服务未启用',
      hint: props.admin
        ? '在服务设置中启用 MCP 并保存，即可创建第一把密钥。'
        : '请联系管理员启用 MCP 服务。',
    }
  if (!space.value.tools.length)
    return {
      title: '暂无可用工具',
      hint: props.admin ? '请先在服务设置中开放工具权限。' : '请联系管理员开放文件工具。',
    }
  return {
    title: props.admin ? '暂无密钥' : '还没有个人密钥',
    hint: props.admin
      ? '为每个客户端单独创建密钥，便于分别控制访问权限。'
      : '最多可用 ' + space.value.limit + ' 把密钥，有效期最长 ' + space.value.days + ' 天。',
  }
})
const address = computed(() => resolveEndpointAddress(space.value, global.serverAddress))
let loadId = 0
function reload() {
  if (props.admin) emit('refreshSettings')
  void refresh()
}

async function refresh() {
  const id = ++loadId
  loading.value = true
  try {
    const { data } = await loadMcpWorkspaceReq()
    if (id !== loadId) return
    space.value = data
    emit('loaded', data)
    failed.value = false
    if (tab.value === 'audit' && !data.auditAvailable) tab.value = 'keys'
  } catch {
    if (loadId === id) failed.value = true
  } finally {
    if (id === loadId) loading.value = false
  }
}
async function navigate(next: string | number) {
  if (next === tab.value || (next === 'audit' && !space.value?.auditAvailable)) return
  if (props.dirty && props.beforeLeave && !(await props.beforeLeave())) return
  selectedKey.value = undefined
  tab.value = next as McpTab
}
async function showMyKeys() {
  await navigate('keys')
  await nextTick()
  keys.value?.showMine()
}
function logFor(key?: number) {
  if (!space.value?.auditAvailable) return
  selectedKey.value = key
  tab.value = 'audit'
}
async function changed(created: boolean) {
  await refresh()
  if (created) keys.value?.reset()
}
function manage(key?: McpKey) {
  panel.value?.open(key)
}
useIntervalFn(() => {
  now.value = Date.now()
}, 1000)
onMounted(refresh)
onUnmounted(() => {
  loadId++
})
defineExpose({ refresh })
</script>
<template>
  <div class="zf-mcp-console space-y-5">
    <nav class="mcp-tabs flex items-center border-b border-border-light" aria-label="MCP 功能">
      <button
        v-for="item in tabs"
        :key="item.value"
        type="button"
        class="zf-btn-action mcp-tab"
        :aria-current="tab === item.value ? 'page' : undefined"
        :data-segment-value="item.value"
        :aria-label="item.label + (item.locked ? '，需 Max 授权' : '')"
        :disabled="item.locked"
        @click="navigate(item.value)"
      >
        <component :is="item.icon" class="tab-icon h-4 w-4" aria-hidden="true" />
        <span class="tab-label">{{ item.label }}</span
        ><span class="tab-short">{{ item.short }}</span>
        <ProBadge v-if="space && item.locked" locked tier="max" variant="compact-split" />
      </button>
      <button
        v-if="tab !== 'audit'"
        type="button"
        class="zf-icon-btn zf-icon-btn--md ml-auto"
        aria-label="刷新 MCP 数据"
        title="刷新 MCP 数据"
        :disabled="loading"
        @click="reload"
      >
        <i-lucide-refresh-cw class="h-4 w-4" :class="{ 'motion-safe:animate-spin': loading }" />
      </button>
    </nav>
    <ZInfoCard v-if="failed" type="warning" title="无法加载 MCP 数据"
      ><el-button type="primary" link @click="reload">重新加载</el-button></ZInfoCard
    >
    <el-skeleton v-else-if="!space" animated :rows="6" />
    <template v-else>
      <ZInfoCard
        v-if="
          disabledReason &&
          ((tab === 'keys' && space.keys.length) || (tab === 'guide' && needsSetup))
        "
        type="warning"
        size="sm"
      >
        {{ disabledReason
        }}<span v-if="!space.enabled">，已有密钥暂时无法调用，重新启用后按原授权恢复。</span>
        <el-button v-if="admin && needsSetup" link type="primary" @click="navigate('settings')"
          >前往服务设置</el-button
        >
      </ZInfoCard>
      <template v-if="tab === 'keys'">
        <div
          v-if="!space.keys.length"
          class="flex min-h-96 flex-col items-center justify-center gap-4 rounded-zf-xl border border-border-light px-5 text-center"
        >
          <div class="mb-2 grid h-16 w-16 place-items-center rounded-zf-xl bg-zp/10 text-zp">
            <i-lucide-power v-if="!space.enabled" class="h-8 w-8" />
            <i-lucide-wrench v-else-if="!space.tools.length" class="h-8 w-8" />
            <KeyIcon v-else class="h-8 w-8" />
          </div>
          <h2 class="text-lg font-semibold text-primary">{{ emptyState.title }}</h2>
          <p class="text-sm text-secondary">{{ emptyState.hint }}</p>
          <el-button
            v-if="needsSetup && admin"
            class="mt-2"
            type="primary"
            @click="navigate('settings')"
          >
            <SettingsIcon class="mr-2 h-4 w-4" />前往服务设置
          </el-button>
          <el-button
            v-else-if="!needsSetup"
            class="mt-2"
            type="primary"
            data-testid="mcp-create-key"
            :disabled="!!disabledReason || loading"
            @click="manage()"
            ><i-lucide-plus class="mr-1 h-4 w-4" />新建密钥</el-button
          >
        </div>
        <McpKeys
          v-else
          ref="keys"
          :space="space"
          :now="now"
          :admin="!!admin"
          :count="count"
          :disabled-reason="disabledReason"
          :loading="loading"
          @manage="manage"
          @audit="logFor"
          @guide="navigate('guide')"
        />
      </template>
      <ExtensionSlot
        v-if="tab === 'audit' && space.auditAvailable"
        name="mcp.audit"
        :admin="admin"
        :space="space"
        :initial-key="selectedKey"
      />
      <div v-if="tab === 'guide'">
        <McpClientConfig v-if="address" :address="address" @keys="showMyKeys" />
        <ZInfoCard v-else type="warning">接入地址无效，请检查站点设置。</ZInfoCard>
      </div>
      <slot v-if="tab === 'settings' && admin" name="settings" :space="space" />
      <McpKeyPanel
        ref="panel"
        :space="space"
        :address="address"
        :now="now"
        @changed="changed"
        @guide="navigate('guide')"
        @audit="logFor"
      />
    </template>
  </div>
</template>
<style scoped>
.zf-mcp-console {
  container-type: inline-size;
}
.mcp-tabs {
  @apply gap-8;
}
.mcp-tab {
  @apply flex min-h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap border-b-2 border-transparent text-sm font-medium text-regular hover:text-zp disabled:cursor-not-allowed disabled:text-secondary;
}
.mcp-tab[aria-current] {
  @apply border-zp font-semibold text-zp;
}
.tab-short {
  display: none;
}
@container (max-width: 620px) {
  .mcp-tabs {
    @apply gap-4;
  }
  .tab-icon {
    display: none;
  }
}
@container (max-width: 425px) {
  .mcp-tabs {
    @apply gap-2;
  }
  .mcp-tab {
    @apply flex-1 gap-0;
  }
  .tab-short {
    display: inline;
  }
  .tab-label {
    display: none;
  }
}
</style>
