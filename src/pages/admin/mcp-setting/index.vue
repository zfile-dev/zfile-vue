<template>
  <AdminSettingLayout
    :show-save-button="!!config"
    show-reset-button
    :save-dirty="dirty"
    :save-loading="saving"
    :save-disabled="saveDisabled"
    save-button-text="保存 MCP 设置"
    @save="save"
    @reset="reset"
  >
    <AdminPageHeader v-if="!config" title="MCP 服务" />
    <AdminSettingSkeleton
      v-if="!config && !loadFailed"
      embedded
      status-card
      save-bar
      :groups="[{ rows: ['input', 'input', 'panel'] }, { rows: ['block'] }]"
    />
    <ZInfoCard v-if="loadFailed" type="warning" title="MCP 配置加载失败">
      <el-button link type="primary" :loading="loading" @click="refresh">重新加载</el-button>
    </ZInfoCard>
    <template v-if="config">
      <AdminStatusCard
        page-heading
        title="MCP 服务"
        :status-text="config.enabled ? '已启用' : '未启用'"
        :tone="config.enabled ? 'success' : 'neutral'"
        :icon="ServerStackIcon"
      >
        <template #description>
          <template v-if="config.enabled && !loadFailed">
            <p>已开放 {{ config.availableToolCount }} 个工具</p>
            <div
              v-if="config.unlockedCapabilities.length"
              class="mt-1 flex flex-wrap items-center gap-1.5"
            >
              <span>当前授权已解锁</span>
              <span
                v-for="capability in config.unlockedCapabilities"
                :key="capability"
                class="rounded-zf-sm bg-zf-tile px-1.5 py-0.5 text-xs"
                >{{ capabilityLabels[capability] ?? capability }}</span
              >
            </div>
          </template>
          <p v-if="draft.enabled !== config.enabled">
            保存后{{ draft.enabled ? '启用' : '停用' }}服务。
          </p>
        </template>
        <template #action>
          <el-switch
            v-model="draft.enabled"
            size="large"
            aria-label="启用 MCP 服务"
            data-testid="mcp-enable"
          />
        </template>
      </AdminStatusCard>

      <AdminSettingGroup id="mcp-connection" title="客户端接入" variant="card" :icon="LinkIcon">
        <AdminSettingRow title="MCP 接入地址" control-width="lg">
          <el-input
            :model-value="address"
            readonly
            aria-label="MCP 接入地址"
            data-testid="mcp-address"
          >
            <template #suffix><ZCopyButton :text="address" label="MCP 接入地址" /></template>
          </el-input>
          <template v-if="!address" #extra>
            <ZInfoCard type="warning" size="sm">
              {{ forcedAddress ? '强制后端地址' : '后端地址' }}格式无效，请前往站点设置检查。
            </ZInfoCard>
          </template>
        </AdminSettingRow>
        <McpKeyRow
          :config="config"
          :address="address"
          :disabled="saveDisabled || saving"
          :dirty="dirty"
          :saved-scopes="savedScopeLabels"
          @refresh="refresh"
        />
        <AdminSettingRow
          v-if="address"
          title="添加到客户端"
          block
          data-admin-search-keywords="客户端配置示例 Claude Code Codex Cursor Streamable HTTP 命令行 JSON TOML"
        >
          <McpClientConfig :address="address" />
        </AdminSettingRow>
      </AdminSettingGroup>

      <AdminSettingGroup
        id="mcp-permissions"
        title="权限分档"
        variant="card"
        :icon="ShieldCheckIcon"
        :changed-count="countChanged(['scopes'])"
      >
        <AdminSettingRow
          title="工具权限"
          block
          v-bind="rowBinding('scopes')"
          data-admin-search-keywords="前台文件 后台配置 日志 只读 写入 删除 连接测试"
        >
          <AdminCheckCardGroup
            v-model="selectedScopes"
            :options="scopeOptions"
            label="MCP 工具权限"
            test-id-prefix="mcp-scope"
            class="sm:grid-cols-2"
          />
          <template
            v-if="draft.scopes.includes('file:write') || draft.scopes.includes('admin:write')"
            #extra
          >
            <ZInfoCard type="warning" size="sm" title="写入权限风险">
              <p v-if="draft.scopes.includes('file:write')">
                文件写入权限允许客户端覆盖和删除文件。
              </p>
              <p v-if="draft.scopes.includes('admin:write')">
                后台写入权限允许修改自定义 JS/CSS、主动测试外部连接，以及设置或重置普通用户密码。
              </p>
              <p>MCP 禁止修改内置管理员的密码、邮箱及双重认证（2FA），禁止读取系统密钥。</p>
            </ZInfoCard>
          </template>
        </AdminSettingRow>
      </AdminSettingGroup>
    </template>
  </AdminSettingLayout>
</template>

<script setup lang="ts">
import { hasHttpResponse, loadMcpConfigReq, updateMcpConfigReq } from '~/api/admin/admin-mcp'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminCheckCardGroup from '~/components/admin/shared/AdminCheckCardGroup.vue'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminStatusCard from '~/components/admin/shared/AdminStatusCard.vue'
import ZCopyButton from '~/components/ZCopyButton.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import useEdition from '~/composables/useEdition'
import useGlobalConfigStore from '~/stores/global-config'
import type { AdminCheckCardOption } from '~/types/admin/check-card'
import type { McpConfigResult, McpConfigUpdate, McpScope } from '~/types/admin/mcp'
import { concatPath } from '~/utils'
import LinkIcon from '~icons/heroicons/link'
import ServerStackIcon from '~icons/heroicons/server-stack'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import McpClientConfig from './components/McpClientConfig.vue'
import McpKeyRow from './components/McpKeyRow.vue'

const scopeOptions: AdminCheckCardOption<McpScope>[] = [
  {
    value: 'file:read',
    title: '前台文件只读',
    description: '列出目录、查看文件信息并读取文本内容。',
  },
  {
    value: 'file:write',
    title: '前台文件写入与删除',
    description: '写入文本、创建目录、移动或删除文件，创建分享和直链。',
  },
  {
    value: 'admin:read',
    title: '后台配置与日志只读',
    description: '查看站点、存储源与用户配置，查询登录、下载及运行日志。',
  },
  {
    value: 'admin:write',
    title: '后台配置修改与连接测试',
    description: '修改配置、管理用户、删除资源，主动测试外部服务连接。',
  },
]
const capabilityLabels: Record<string, string> = {
  webdavConfig: 'WebDAV 配置',
  onlyOfficeHistory: 'OnlyOffice 文档历史',
  thumbnail: '缩略图',
  accessRule: '访问规则',
  dirCache: '目录缓存',
  fileSearch: '文件搜索',
  auditLog: '审计日志',
}
const orderedScopes = (scopes: McpScope[]) =>
  scopeOptions.map((option) => option.value).filter((scope) => scopes.includes(scope))
const sameScopes = (a: McpScope[], b: McpScope[]) =>
  a.length === b.length && a.every((scope, index) => scope === b[index])
const resolveEndpointAddress = (rawBase: string, endpointPath?: string, allowRelative = false) => {
  if (!endpointPath) return ''
  const trimmed = rawBase.trim()
  if (!trimmed) {
    return allowRelative ? concatPath(window.location.origin, endpointPath) : ''
  }
  try {
    const url = allowRelative ? new URL(trimmed, window.location.origin) : new URL(trimmed)
    const protocol = url.protocol.toLowerCase()
    if ((protocol !== 'http:' && protocol !== 'https:') || url.search || url.hash) {
      return ''
    }
    const basePath = url.pathname === '/' ? '' : url.pathname
    return concatPath(url.origin, basePath, endpointPath)
  } catch {
    return ''
  }
}
const config = ref<McpConfigResult | null>(null)
const savedScopeLabels = computed(() =>
  scopeOptions
    .filter((option) => config.value?.scopes.includes(option.value))
    .map((option) => option.title)
)
const draft = ref<McpConfigUpdate>({ enabled: false, scopes: [] })
const selectedScopes = computed({
  get: () => draft.value.scopes,
  set: (scopes: McpScope[]) => {
    draft.value.scopes = orderedScopes(scopes)
  },
})
const { dirty, getSaved, markSaved } = useSnapshotDirty(() => draft.value)
const { rowBinding, countChanged } = useSettingFieldChanges(draft, getSaved, { scopes: ['scopes'] })
const reset = () => {
  const saved = getSaved()
  if (saved) draft.value = saved
}

const { proAuthorized, maxAuthorized } = useEdition()
const globalConfigStore = useGlobalConfigStore()
const forcedAddress = computed(() => (config.value?.forceBackendAddress || '').trim())
const address = computed(() => {
  const endpointPath = config.value?.endpointPath
  if (forcedAddress.value) {
    return resolveEndpointAddress(forcedAddress.value, endpointPath, false)
  }
  return resolveEndpointAddress(globalConfigStore.serverAddress || '', endpointPath, true)
})
const loading = ref(false)
const loadFailed = ref(false)
const saving = ref(false)
const saveDisabled = computed(() => loading.value || loadFailed.value)
const toast = useToast()
let revision = 0
const refresh = async () => {
  const current = ++revision
  loading.value = true
  try {
    const mcp = await loadMcpConfigReq()
    if (current !== revision) return
    const saved: McpConfigUpdate = {
      enabled: mcp.data.enabled,
      scopes: orderedScopes(mcp.data.scopes),
    }
    const previousSaved = getSaved()
    if (!previousSaved) {
      draft.value = { enabled: saved.enabled, scopes: [...saved.scopes] }
    } else {
      draft.value = {
        enabled:
          draft.value.enabled === previousSaved.enabled ? saved.enabled : draft.value.enabled,
        scopes: sameScopes(draft.value.scopes, previousSaved.scopes)
          ? [...saved.scopes]
          : [...draft.value.scopes],
      }
    }
    markSaved(saved)
    config.value = mcp.data
    loadFailed.value = false
  } catch {
    if (current === revision) loadFailed.value = true
  } finally {
    if (current === revision) loading.value = false
  }
}
watch([proAuthorized, maxAuthorized], refresh, { immediate: true })

const save = async () => {
  if (saving.value || saveDisabled.value) return
  saving.value = true
  const submitted: McpConfigUpdate = {
    enabled: draft.value.enabled,
    scopes: [...draft.value.scopes],
  }
  try {
    await updateMcpConfigReq(submitted)
    markSaved(submitted)
    toast.success('MCP 设置已保存')
    await refresh()
  } catch (err) {
    if (!hasHttpResponse(err)) {
      toast.error('保存 MCP 设置失败')
    }
  } finally {
    saving.value = false
  }
}
useUnsavedChangesGuard(dirty, { saving, saveDisabled, save })
</script>

<route lang="yaml">
meta:
  layout: admin
  name: MCP 服务
</route>
