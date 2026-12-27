<template>
  <AdminSettingLayout
    :show-save-button="!!config && tab === 'settings'"
    show-reset-button
    :save-dirty="dirty"
    :save-loading="saving"
    :save-disabled="saveDisabled"
    save-button-text="保存 MCP 设置"
    @save="save"
    @reset="reset"
  >
    <AdminPageHeader title="MCP 服务">
      <template v-if="config && tab !== 'settings'" #badge>
        <span
          class="flex items-center gap-1.5 rounded-zf-sm px-2 py-1 text-xs font-medium tracking-normal"
          :class="config.enabled ? 'bg-success-soft text-success' : 'bg-zf-tile text-secondary'"
          ><i
            class="h-1.5 w-1.5 rounded-full"
            :class="config.enabled ? 'bg-success' : 'bg-placeholder'"
          />{{ config.enabled ? '已启用' : workspace?.keys.length ? '已停用' : '未启用' }}</span
        >
      </template>
      <template
        v-if="
          workspace?.enabled &&
          workspace.keys.length &&
          address &&
          (tab === 'keys' || tab === 'audit')
        "
        #action
      >
        <div class="flex min-w-0 items-center gap-2 text-xs text-secondary">
          <i-lucide-link-2 class="h-4 w-4 shrink-0" /><code class="truncate" :title="address">{{
            address
          }}</code>
          <ZCopyButton :text="address" label="MCP 接入地址" />
        </div>
      </template>
    </AdminPageHeader>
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
    <McpConsole
      v-if="config"
      ref="consoleView"
      v-model:tab="tab"
      admin
      :dirty="dirty"
      :before-leave="confirmNavigation"
      @loaded="workspace = $event"
      @refresh-settings="refresh"
    >
      <template #settings="{ space }">
        <div class="space-y-5">
          <div v-if="stale" ref="conflictNotice" role="alert" tabindex="-1">
            <ZInfoCard type="warning" title="其他窗口已更新 MCP 设置">
              当前草稿尚未保存。请刷新并核对最新的权限和策略。
              <el-button link type="primary" :loading="loading" @click="refresh"
                >刷新设置</el-button
              >
            </ZInfoCard>
          </div>
          <ZInfoCard v-else-if="remoteChanges.length" type="warning" title="已同步其他窗口的修改">
            {{ remoteChanges.join('、') }}已采用最新设置。其余草稿已保留，请核对后再保存。
          </ZInfoCard>
          <AdminStatusCard
            title="启用 MCP 服务"
            :status-text="config.enabled ? '已启用' : space.keys.length ? '已停用' : '未启用'"
            :tone="config.enabled ? 'success' : 'neutral'"
            :icon="ServerStackIcon"
          >
            <template #action
              ><el-switch
                v-model="draft.enabled"
                aria-label="启用 MCP 服务"
                data-testid="mcp-enable"
            /></template>
            <template #description>
              <p v-if="draft.enabled !== config.enabled">
                {{
                  draft.enabled
                    ? '保存后启用服务。'
                    : '保存后所有密钥将暂停调用，未完成的任务将失效。'
                }}
              </p>
              <template v-else-if="config.enabled && !loadFailed">
                已开放 {{ config.availableToolCount }} 个工具
                <span v-if="config.unlockedCapabilities.length" class="block"
                  >已解锁
                  {{
                    config.unlockedCapabilities
                      .map((item) => capabilityLabels[item] ?? item)
                      .join('、')
                  }}</span
                >
              </template>
            </template>
          </AdminStatusCard>
          <div class="settings-columns grid items-start gap-6">
            <div class="min-w-0 space-y-5">
              <AdminSettingGroup
                id="mcp-connection"
                :changed-count="countChanged(['audit'])"
                title="基本设置"
                variant="card"
                :icon="LinkIcon"
              >
                <AdminSettingRow title="MCP 接入地址" control-width="md">
                  <el-input
                    :model-value="address"
                    readonly
                    aria-label="MCP 接入地址"
                    data-testid="mcp-address"
                  >
                    <template #suffix
                      ><ZCopyButton :text="address" label="MCP 接入地址"
                    /></template>
                  </el-input>
                  <template v-if="!address" #extra>
                    <ZInfoCard type="warning" size="sm">
                      {{
                        forcedAddress ? '强制后端地址' : '后端地址'
                      }}格式无效，请前往站点设置检查。
                    </ZInfoCard>
                  </template>
                </AdminSettingRow>
                <ExtensionSlot
                  v-if="draft.audit && config.audit"
                  v-model="draft.audit"
                  name="mcp.audit-settings"
                  :saved="config.audit"
                  :error="auditError"
                />
                <AdminSettingRow
                  v-else
                  title="调用审计"
                  control-width="auto"
                  description="激活 Max 后可设置记录范围和保留天数。"
                >
                  <ProBadge locked tier="max" />
                </AdminSettingRow>
              </AdminSettingGroup>
              <AdminSettingGroup
                id="mcp-permissions"
                title="站点工具权限上限"
                variant="card"
                :icon="ShieldCheckIcon"
                :changed-count="countChanged(['scopes'])"
              >
                <AdminSettingRow
                  title="工具权限"
                  block
                  v-bind="rowBinding('scopes')"
                  data-admin-search-keywords="前台文件 文件搜索 上传 冲突预检 下载 收藏 后台配置 规则预览 权限模板 批量授权 登录策略 分享 短链 日志筛选 只读 写入 删除 连接测试"
                >
                  <AdminCheckCardGroup
                    v-model="selectedScopes"
                    :options="scopeOptions"
                    label="MCP 工具权限"
                    test-id-prefix="mcp-scope"
                    class="scope-grid"
                  >
                    <template #description="{ option }">
                      {{ option.description }}
                      <span v-if="option.value === 'file:write'" class="scope-impact">
                        上传、写入、移动、复制和重命名可覆盖同名文件。删除工具可移除整个目录。
                      </span>
                      <span v-else-if="option.value === 'admin:write'" class="scope-impact">
                        站点设置可改登录方式和脚本。用户管理可重置普通用户密码、批量改权限。
                      </span>
                    </template>
                  </AdminCheckCardGroup>
                  <template v-if="draft.scopes.includes('admin:write')" #extra>
                    <p class="text-xs leading-5 text-secondary">
                      后台工具不能读取系统密钥，也不能修改内置管理员的密码、邮箱或双重认证。
                    </p>
                  </template>
                </AdminSettingRow>
              </AdminSettingGroup>
              <p class="text-xs text-secondary">
                新密钥只会获得单独勾选的工具。已保存的站点权限上限为{{
                  savedScopeLabels.join('、') || '未开放'
                }}。
              </p>
            </div>
            <ExtensionSlot
              v-if="proAuthorized && space.personalAvailable"
              v-model="draft.policy"
              name="mcp.members"
              :users="space.users"
            />
            <AdminSettingGroup v-else title="个人密钥" variant="card" :icon="UsersIcon">
              <template #badge><ProBadge locked /></template>
              <AdminSettingRow
                title="开放范围"
                control-width="sm"
                description="激活 Pro 后可向指定用户或全部用户开放个人密钥，设置数量、有效期与写入权限。"
              >
                <el-select
                  disabled
                  :model-value="draft.policy.access"
                  aria-label="个人密钥开放范围"
                >
                  <el-option label="仅管理员" value="off" /><el-option
                    label="指定用户"
                    value="selected"
                  /><el-option label="全部用户" value="all" />
                </el-select>
              </AdminSettingRow>
              <ZInfoCard
                v-if="config.policy.access !== 'off'"
                type="warning"
                title="个人密钥暂不可用"
              >
                <template v-if="draft.policy.access !== 'off'">
                  上次保存的个人准入仍然保留，Pro 授权恢复后将再次生效。
                  <el-button link type="primary" @click="draft.policy.access = 'off'"
                    >改为仅管理员</el-button
                  >
                </template>
                <template v-else>保存后将关闭个人准入，恢复授权也不会自动开放。</template>
              </ZInfoCard>
            </AdminSettingGroup>
          </div>
        </div>
      </template>
    </McpConsole>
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
import LinkIcon from '~icons/heroicons/link'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import ZCopyButton from '~/components/ZCopyButton.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import useSettingFieldChanges from '~/composables/admin/useSettingFieldChanges'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import useEdition from '~/composables/useEdition'
import useGlobalConfigStore from '~/stores/global-config'
import type { AdminCheckCardOption } from '~/types/admin/check-card'
import type { McpConfigResult, McpSettings, McpScope } from '~/types/admin/mcp'
import { live, resolveEndpointAddress } from '~/components/mcp/format'
import UsersIcon from '~icons/lucide/users-round'
import ServerStackIcon from '~icons/heroicons/server-stack'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import McpConsole from '~/components/mcp/McpConsole.vue'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import MessageBox from '~/components/messageBox/messageBox'
import type { McpWorkspace, McpTab, McpPolicy } from '~/types/admin/mcp'

const consoleView = ref<InstanceType<typeof McpConsole>>()
const workspace = ref<McpWorkspace>()
const tab = ref<McpTab>('keys')
const defaultPolicy = (): McpPolicy => ({
  access: 'off',
  users: [],
  limit: 3,
  days: 90,
  allowWrite: false,
})

const scopeOptions: AdminCheckCardOption<McpScope>[] = [
  {
    value: 'file:read',
    title: '前台文件只读',
    description: '筛选和排序目录内容，查看收藏及文件信息，读取文本或分块下载文件。',
  },
  {
    value: 'file:write',
    title: '前台文件写入与删除',
    description: '管理文件、目录和收藏，创建分享、直链和短链。',
  },
  {
    value: 'admin:read',
    title: '后台配置与日志只读',
    description: '查看配置、用户、分享和短链，筛选日志，按用户预览规则。',
  },
  {
    value: 'admin:write',
    title: '后台配置修改与连接测试',
    description: '管理站点、账号和权限，测试外部连接，删除分享或短链。',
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
  ldap: 'LDAP 登录',
  ssoDirectory: '组织同步',
}
const orderedScopes = (scopes: McpScope[]) =>
  scopeOptions.map((option) => option.value).filter((scope) => scopes.includes(scope))
const config = ref<McpConfigResult | null>(null)
const savedScopeLabels = computed(() =>
  scopeOptions
    .filter((option) => config.value?.scopes.includes(option.value))
    .map((option) => option.title)
)
const draft = ref<McpSettings>({ enabled: false, scopes: [], policy: defaultPolicy(), audit: null })
const selectedScopes = computed({
  get: () => draft.value.scopes,
  set: (scopes: McpScope[]) => {
    draft.value.scopes = orderedScopes(scopes)
  },
})
const { dirty, getSaved, markSaved } = useSnapshotDirty(() => draft.value)
const { rowBinding, countChanged } = useSettingFieldChanges(draft, getSaved, {
  scopes: ['scopes'],
  policy: ['policy'],
  audit: ['audit'],
})
const remoteChanges = ref<string[]>([])
const stale = ref(false)
const conflictNotice = ref<HTMLElement>()
watch(
  stale,
  (conflict) => {
    if (conflict) conflictNotice.value?.focus()
  },
  { flush: 'post' }
)
const reset = () => {
  remoteChanges.value = []
  const saved = getSaved()
  if (saved) draft.value = saved
}

const { proAuthorized, maxAuthorized } = useEdition()
const globalConfigStore = useGlobalConfigStore()
const forcedAddress = computed(() => (config.value?.forceBackendAddress || '').trim())
const address = computed(() =>
  resolveEndpointAddress(config.value, globalConfigStore.serverAddress)
)
const loading = ref(false)
const loadFailed = ref(false)
const saving = ref(false)
const validAmount = (value: number, max: number) =>
  Number.isInteger(value) && value >= 1 && value <= max
const auditError = computed(() => {
  const audit = draft.value.audit
  return audit && !validAmount(audit.retentionDays, 3650) ? '请输入 1 至 3650 之间的整数' : ''
})
const saveDisabled = computed(
  () => loading.value || loadFailed.value || stale.value || !config.value || !!auditError.value
)
const toast = useToast()
const policyLabels: Record<keyof McpPolicy, string> = {
  access: '个人准入',
  users: '指定用户',
  allowWrite: '个人写入',
  limit: '密钥上限',
  days: '有效期',
}
function mergeDraft(previous: McpSettings, latest: McpSettings): McpSettings {
  const local = draft.value
  const changes = new Set<string>()
  function merge<T>(before: T, edited: T, server: T, name: string): T {
    if (JSON.stringify(server) === JSON.stringify(before)) return edited
    if (JSON.stringify(server) !== JSON.stringify(edited)) changes.add(name)
    return server
  }
  const policy = { ...latest.policy }
  function mergePolicy<K extends keyof McpPolicy>(key: K) {
    if (!proAuthorized.value && !(key === 'access' && local.policy.access === 'off')) {
      if (JSON.stringify(local.policy[key]) !== JSON.stringify(latest.policy[key]))
        changes.add(policyLabels[key])
      return
    }
    policy[key] = merge(
      previous.policy[key],
      local.policy[key],
      latest.policy[key],
      policyLabels[key]
    )
  }
  for (const key of Object.keys(policyLabels) as (keyof McpPolicy)[]) mergePolicy(key)
  policy.users = [...policy.users]
  const scopes = scopeOptions
    .map((o) => o.value)
    .filter((scope) =>
      merge(
        previous.scopes.includes(scope),
        local.scopes.includes(scope),
        latest.scopes.includes(scope),
        '工具权限'
      )
    )
  const enabled = merge(previous.enabled, local.enabled, latest.enabled, '服务状态')
  const audit = latest.audit ? { ...latest.audit } : null
  if (audit && previous.audit && local.audit) {
    audit.mode = merge(previous.audit.mode, local.audit.mode, audit.mode, '调用审计')
    audit.retentionDays = merge(
      previous.audit.retentionDays,
      local.audit.retentionDays,
      audit.retentionDays,
      '审计保留天数'
    )
  }
  remoteChanges.value = [...changes]
  return { enabled, scopes, policy, audit }
}
let revision = 0
const refresh = async () => {
  const current = ++revision
  loading.value = true
  try {
    const mcp = await loadMcpConfigReq()
    if (current !== revision) return
    const saved: McpSettings = {
      enabled: mcp.data.enabled,
      scopes: orderedScopes(mcp.data.scopes),
      policy: mcp.data.policy,
      audit: mcp.data.audit ?? null,
    }
    const previousSaved = getSaved()
    if (previousSaved && dirty.value) {
      draft.value = mergeDraft(previousSaved, saved)
    } else {
      draft.value = JSON.parse(JSON.stringify(saved))
      remoteChanges.value = []
    }
    stale.value = false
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

function affectedKeys(saved: McpSettings, next: McpSettings) {
  const space = workspace.value
  if (!space || !saved.enabled) return []
  const previous = saved.policy
  const policy = next.policy
  const admits = (p: McpPolicy, userId: number) =>
    userId === 1 || p.access === 'all' || (p.access === 'selected' && p.users.includes(userId))
  return space.keys.filter((key) => {
    if (!key.enabled || !live(key) || !admits(previous, key.userId)) return false
    if (!next.enabled || !admits(policy, key.userId)) return true
    return space.tools.some((tool) => {
      if (!key.grant.tools.includes(tool.name)) return false
      if (key.userId !== 1 && tool.scope === 'file:write') {
        if (!previous.allowWrite) return false
        if (!policy.allowWrite) return true
      }
      return !next.scopes.includes(tool.scope)
    })
  })
}

const save = async () => {
  const saved = getSaved()
  if (saving.value || saveDisabled.value || !config.value || !saved) return
  const p = draft.value.policy
  if (p.access === 'off') {
    if (!validAmount(p.limit, 100)) p.limit = saved.policy.limit
    if (!validAmount(p.days, 3650)) p.days = saved.policy.days
  }
  if (
    (p.access === 'selected' && !p.users.length) ||
    !validAmount(p.limit, 100) ||
    !validAmount(p.days, 3650)
  ) {
    toast.error('请检查个人密钥开放范围、数量和有效期')
    return
  }
  const version = config.value.revision
  const submitted: McpSettings = {
    enabled: draft.value.enabled,
    scopes: [...draft.value.scopes],
    policy: { ...p, users: [...p.users] },
    audit: draft.value.audit ? { ...draft.value.audit } : null,
  }
  try {
    const impact = affectedKeys(saved, submitted)
    if (
      impact.length &&
      !(await MessageBox.confirm(
        '有 ' +
          impact.length +
          ' 把密钥可能受影响，包括' +
          impact
            .slice(0, 3)
            .map((k) => k.name)
            .join('、') +
          '。被收回权限所涉及的任务将失效。',
        '更新 MCP 服务设置？',
        { type: 'warning', confirmButtonText: '确认保存', cancelButtonText: '返回修改' }
      ).then(
        () => true,
        () => false
      ))
    )
      return
    saving.value = true
    await updateMcpConfigReq({ ...submitted, revision: version })
    markSaved(submitted)
    toast.success('MCP 设置已保存')
    await refresh()
    await consoleView.value?.refresh()
    if (
      submitted.enabled &&
      (!saved.enabled || !saved.scopes.length) &&
      workspace.value?.enabled &&
      workspace.value.tools.length &&
      !dirty.value
    )
      tab.value = 'keys'
  } catch (err) {
    const failure = err as { status?: number; response?: { status?: number } } | null
    if ((failure?.response?.status ?? failure?.status) === 409) {
      stale.value = true
    } else if (!hasHttpResponse(err)) {
      toast.error('保存 MCP 设置失败')
    }
  } finally {
    saving.value = false
  }
}
const confirmLeave = useUnsavedChangesGuard(dirty, { saving, saveDisabled, save })
async function confirmNavigation() {
  if (!(await confirmLeave())) return false
  if (dirty.value) reset()
  return true
}
</script>

<style scoped>
.settings-columns {
  grid-template-columns: minmax(0, 1fr);
}
@container (min-width:960px) {
  .settings-columns {
    grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
  }
}
.scope-grid {
  grid-template-columns: minmax(0, 1fr);
}
@container (min-width: 26rem) {
  .scope-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.scope-impact {
  @apply mt-1 block text-warning;
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: MCP 服务
</route>
