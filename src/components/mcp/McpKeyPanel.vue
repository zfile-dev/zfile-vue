<script setup lang="ts">
import {
  changeMcpKeyReq,
  createMcpKeyReq,
  editMcpKeyReq,
  rotateMcpKeyReq,
  hasHttpResponse,
} from '~/api/admin/admin-mcp'
import type { McpWorkspace, McpKey, McpKeySpec, McpCreatedKeyResult } from '~/types/admin/mcp'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZCopyButton from '~/components/ZCopyButton.vue'
import MessageBox from '~/components/messageBox/messageBox'
import McpAgentPrompt from './McpAgentPrompt.vue'
import McpGrantDetails from './McpGrantDetails.vue'
import McpGrantPicker from './McpGrantPicker.vue'
import {
  live,
  memberLabel,
  keyStates,
  keyState,
  operationNames,
  canEditKey,
  storesLabel,
  time,
  unavailableStores,
} from './format'
import { useToast } from '~/composables/useToast'

const props = defineProps<{ space: McpWorkspace; address: string; now: number }>()
const emit = defineEmits<{ changed: [boolean]; audit: [number]; guide: [] }>()
const toast = useToast()
const dialog = ref<InstanceType<typeof ZDialog>>()
const visible = ref(false),
  busy = ref(false),
  editorMode = ref<'key' | 'permissions'>()
const editing = computed(() => !!editorMode.value)
const permissionsOnly = computed(() => editorMode.value === 'permissions')
const current = ref<McpKey>()
const secret = shallowRef<{ key: McpCreatedKeyResult; abort: AbortController }>()
const title = computed(() => {
  if (secret.value) return current.value ? '密钥已轮换' : '密钥已创建'
  if (permissionsOnly.value) return '修改权限'
  if (!editing.value) return '密钥详情'
  return current.value ? '编辑密钥' : '新建密钥'
})
const width = computed(() => {
  if (permissionsOnly.value) return 'min(640px, 94vw)'
  return editing.value ? 'min(980px, 94vw)' : 'min(560px, 94vw)'
})
const personal = computed(() => props.space.actorId !== 1)
const self = computed(() => current.value?.userId === props.space.actorId)
const duration = ref<number | 'existing' | 'custom'>(30)
const fixed = ref<number | null>(null)
const days = computed(() =>
  [7, 30, 90, 180, 365, props.space.days]
    .filter((d, i, list) => (!personal.value || d <= props.space.days) && list.indexOf(d) === i)
    .sort((a, b) => a - b)
)
const draft = ref<McpKeySpec>()
const sameMembers = <T,>(original: T[], next: T[]) =>
  original.length === next.length && original.every((id) => next.includes(id))
const grantChanged = computed(() => {
  const original = current.value?.grant
  const next = draft.value?.grant
  if (!original || !next) return true
  return (
    original.allStorages !== next.allStorages ||
    (!next.allStorages && !sameMembers(original.storageIds, next.storageIds)) ||
    !sameMembers(original.tools, next.tools) ||
    !sameMembers(original.operations, next.operations)
  )
})
const editable = computed(
  () => !!current.value && canEditKey(props.space, current.value, props.now)
)
const toolCount = computed(() => {
  const grant = draft.value?.grant
  return grant
    ? props.space.tools.filter(
        (t) => grant.tools.includes(t.name) && (grant.allStorages || t.scoped)
      ).length
    : 0
})
const storeCount = computed(() => {
  const grant = draft.value?.grant
  if (!grant) return 0
  return grant.allStorages
    ? props.space.storages.length
    : grant.storageIds.length - unavailableStores(props.space, grant).length
})
watch(
  () => draft.value?.grant,
  () => {
    if (errorAt.value === 'scope') error.value = ''
  },
  { deep: true }
)
const error = ref(''),
  errorAt = ref('')
const nameInput = ref<{ focus: () => void }>()
const choices = ref<HTMLElement>()
const periodInput = ref<HTMLElement>()
const editingData = computed(() =>
  editing.value ? { draft: draft.value, duration: duration.value, fixed: fixed.value } : undefined
)
let mounted = true
let created = false
const day = 86400000
function clearSecret() {
  secret.value?.abort.abort()
  secret.value = undefined
}
onBeforeUnmount(() => {
  mounted = false
  clearSecret()
})
function open(k?: McpKey) {
  if (busy.value || visible.value) return
  created = false
  clearSecret()
  current.value = k
  editorMode.value = undefined
  error.value = ''
  if (!k) edit()
  visible.value = true
}
function edit(mode?: 'permissions') {
  const k = current.value
  if (mode === 'permissions' && !editable.value) return
  error.value = ''
  duration.value = k ? 'existing' : personal.value ? Math.min(30, props.space.days) : 30
  fixed.value = null
  draft.value = {
    name: k?.name || '',
    revision: k?.revision,
    expiresAt: k?.expiresAt || 0,
    grant: k
      ? JSON.parse(JSON.stringify(k.grant))
      : {
          allStorages: false,
          storageIds: [],
          operations: [],
          tools: props.space.tools
            .filter((t) => t.scope === 'file:read' && t.scoped)
            .map((t) => t.name),
        },
  }
  editorMode.value = mode ?? 'key'
  nextTick(() => {
    dialog.value?.scrollToTop()
    dialog.value?.resetFormSnapshot()
    nameInput.value?.focus()
  })
}
function fail(where: string, text: string): undefined {
  errorAt.value = where
  error.value = text
  if (where === 'name') nameInput.value?.focus()
  else
    (where === 'duration' ? periodInput.value : choices.value)?.scrollIntoView({ block: 'nearest' })
}
function expiry() {
  if (duration.value === 'existing') return current.value?.expiresAt ?? 0
  if (duration.value === 'custom') return fixed.value || -1
  return duration.value ? Date.now() + duration.value * day : 0
}
function selectDate() {
  if (fixed.value != null) fixed.value = Number(fixed.value)
  error.value = ''
}

function showGuide() {
  visible.value = false
  emit('guide')
}
function showCalls() {
  if (!current.value) return
  visible.value = false
  emit('audit', current.value.id)
}

function validDate(d: Date) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return (
    d.getTime() < start.getTime() ||
    (personal.value && d.getTime() > Date.now() + props.space.days * day)
  )
}
function validated(): McpKeySpec | undefined {
  const source = draft.value!
  const name = permissionsOnly.value ? source.name : source.name.trim()
  if (!name) return fail('name', '请填写密钥名称')
  if (
    !permissionsOnly.value &&
    props.space.keys.some(
      (k) =>
        k.id !== current.value?.id &&
        k.userId === props.space.actorId &&
        !k.revoked &&
        k.name.toLowerCase() === name.toLowerCase()
    )
  )
    return fail('name', '此账户已有同名密钥')
  const expiresAt = expiry()
  if (
    duration.value === 'custom' &&
    (expiresAt <= Date.now() || (personal.value && expiresAt > Date.now() + props.space.days * day))
  )
    return fail('duration', '请选择有效期内的未来时间')
  const grant = source.grant
  if (!grantChanged.value) return { name, expiresAt, revision: source.revision, grant }
  if (unavailableStores(props.space, grant).length) return fail('scope', '请先移除不可用的存储源')
  if (!grant.allStorages && !grant.storageIds.length) return fail('scope', '请至少选择一个存储源')
  const tools = props.space.tools.filter(
    (t) => grant.tools.includes(t.name) && (grant.allStorages || t.scoped)
  )
  if (!tools.length) return fail('scope', '请至少选择一个可用工具')
  const operations = grant.operations.filter((id) => tools.some((t) => t.operations.includes(id)))
  if (
    tools.some((t) => ['zfile_user_toggle', 'zfile_storage_toggle'].includes(t.name)) &&
    !operations.includes('switch')
  )
    return fail('scope', '使用启停工具需开启「改变用户或存储源启用状态」')
  return {
    name,
    expiresAt,
    revision: source.revision,
    grant: {
      tools: tools.map((t) => t.name),
      operations,
      allStorages: grant.allStorages,
      storageIds: grant.allStorages ? [] : grant.storageIds,
    },
  }
}
const confirm = (text: string, title: string, action: string, danger = false) =>
  MessageBox.confirm(text, title, {
    type: 'warning',
    danger,
    confirmButtonText: action,
    cancelButtonText: '取消',
  }).then(
    () => true,
    () => false
  )
function reveal(key: McpCreatedKeyResult) {
  if (!mounted) return
  editorMode.value = undefined
  secret.value = { key, abort: new AbortController() }
  created = !current.value
}
async function save() {
  if (busy.value) return
  error.value = ''
  const spec = validated()
  if (!spec) return
  const k = current.value
  busy.value = true
  try {
    if (!k) {
      const result = await createMcpKeyReq(spec)
      reveal(result.data)
    } else {
      const { grant, ...metadata } = spec
      const updateGrant = grantChanged.value
      if (!updateGrant && k.name === spec.name && k.expiresAt === spec.expiresAt) {
        visible.value = false
        return
      }
      const summary: string[] = []
      if (updateGrant) {
        const added = grant.tools.filter((t) => !k.grant.tools.includes(t))
        const removed = k.grant.tools.filter((t) => !grant.tools.includes(t))
        const lost = k.grant.operations.filter((o) => !grant.operations.includes(o))
        const names = (ids: string[]) => ids.map((o) => operationNames[o] || o).join('、')
        summary.push(
          '存储源范围为' + storesLabel(props.space, grant, true) + '。',
          '新增 ' + added.length + ' 个工具，移除 ' + removed.length + ' 个工具。'
        )
        if (grant.operations.length) summary.push('附加授权包括' + names(grant.operations) + '。')
        if (lost.length) summary.push('将移除附加授权「' + names(lost) + '」。')
      } else {
        summary.push('工具、附加授权和存储源范围保持不变。')
      }
      if (updateGrant) summary.push('权限修改将在下次请求时生效。')
      if (
        !(await confirm(summary.join(''), '保存「' + k.name + '」的修改？', '确认保存')) ||
        !mounted
      )
        return
      await editMcpKeyReq(k.id, updateGrant ? spec : metadata)
      visible.value = false
      toast.success('密钥设置已保存')
    }
  } catch (e) {
    if (!hasHttpResponse(e)) toast.error('未能确认保存结果，请先刷新密钥列表核对')
  } finally {
    busy.value = false
  }
}
const actions = {
  rotate: ['轮换密钥', '旧密钥立即失效。需要在所有相关客户端重新配置，新密钥只显示一次。'],
  revoke: ['撤销密钥', '此密钥将永久失效，历史审计记录保留。'],
  disable: ['停用密钥', '将停止此密钥的调用并中止未完成的传输，之后可以重新启用。'],
  enable: ['启用密钥', '客户端将恢复使用这把密钥已获得的权限。'],
} as const
async function change(action: keyof typeof actions) {
  const k = current.value
  if (!k || busy.value) return
  const [label, text] = actions[action]
  busy.value = true
  try {
    if (
      !(await confirm(
        text,
        label + '「' + k.name + '」？',
        label,
        action === 'revoke' || action === 'rotate'
      )) ||
      !mounted
    )
      return
    if (action === 'rotate') reveal((await rotateMcpKeyReq(k.id, k.revision)).data)
    else {
      await changeMcpKeyReq(k.id, k.revision, action)
      visible.value = false
      toast.success(label + '成功')
    }
  } catch (e) {
    if (!hasHttpResponse(e)) toast.error('操作结果未确认，请刷新密钥列表核对')
  } finally {
    busy.value = false
  }
}
function closed() {
  clearSecret()
  draft.value = undefined
  editorMode.value = undefined
  emit('changed', created)
}
const beforeClose = (done: () => void) => {
  if (!busy.value) done()
}
defineExpose({ open })
</script>
<template>
  <ZDialog
    ref="dialog"
    v-model="visible"
    modal-class="zf-mcp-overlay"
    dialog-class="zf-dialog-max-h-90 zf-dialog-body-scroll"
    :width="width"
    :title="title"
    :subtitle="
      current && editing
        ? permissionsOnly
          ? current.name
          : memberLabel(space, current.userId)
        : undefined
    "
    append-to-body
    destroy-on-close
    :form-data="editingData"
    :before-close="beforeClose"
    @opened="nameInput?.focus()"
    @closed="closed"
  >
    <div class="min-w-0 space-y-5 text-sm text-regular" :inert="busy">
      <template v-if="secret">
        <ZInfoCard type="warning" size="sm"
          >完整密钥只显示一次。请立即复制并妥善保存，关闭后无法再次查看。</ZInfoCard
        >
        <div class="space-y-2">
          <h3 class="font-medium text-primary">{{ current?.name || draft?.name }}</h3>
          <div class="flex items-center gap-2 rounded-zf-md bg-zf-tile p-3">
            <code class="min-w-0 flex-1 select-all break-all">{{ secret.key.plainKey }}</code>
            <ZCopyButton
              :text="secret.key.plainKey"
              :signal="secret.abort.signal"
              label="MCP 密钥"
            />
          </div>
        </div>
        <div v-if="address" class="flex items-center justify-between gap-2">
          <span class="break-all">{{ address }}</span
          ><ZCopyButton :text="address" label="MCP 接入地址" />
        </div>
        <McpAgentPrompt
          v-if="address"
          :address="address"
          :plain-key="secret.key.plainKey"
          :signal="secret.abort.signal"
        />
      </template>
      <template v-else-if="editing && draft">
        <div ref="choices" class="grid min-w-0 gap-6" :class="{ 'key-editor': !permissionsOnly }">
          <McpGrantPicker v-model="draft.grant" :space="space">
            <template v-if="!permissionsOnly" #fields>
              <el-form label-position="top" class="zf-dialog-form" @submit.prevent="save">
                <el-form-item label="密钥名称" required :error="errorAt === 'name' ? error : ''">
                  <el-input
                    ref="nameInput"
                    v-model="draft.name"
                    maxlength="64"
                    autocomplete="off"
                    placeholder="例如，文档检索助手"
                    aria-label="密钥名称"
                    data-testid="mcp-key-name"
                    @input="error = ''"
                  />
                </el-form-item>
                <div ref="periodInput">
                  <el-form-item label="有效期" :error="errorAt === 'duration' ? error : ''">
                    <div class="grid w-full min-w-0 gap-2">
                      <el-select
                        v-model="duration"
                        class="min-w-0"
                        aria-label="有效期"
                        @change="error = ''"
                      >
                        <el-option v-if="current" label="保持原有效期" value="existing" />
                        <el-option v-for="n in days" :key="n" :label="n + ' 天'" :value="n" />
                        <el-option v-if="!personal" label="长期有效" :value="0" />
                        <el-option label="指定到期时间" value="custom" />
                      </el-select>
                      <el-date-picker
                        v-if="duration === 'custom'"
                        v-model="fixed"
                        type="datetime"
                        value-format="x"
                        :disabled-date="validDate"
                        placeholder="选择日期与时间"
                        @change="selectDate"
                      />
                      <span v-else class="text-xs text-secondary">{{
                        expiry() ? time(expiry()) + ' 到期' : '长期有效'
                      }}</span>
                    </div>
                  </el-form-item>
                </div>
              </el-form>
            </template>
          </McpGrantPicker>
        </div>
      </template>
      <template v-else-if="current">
        <div class="flex min-w-0 items-center gap-3">
          <i-lucide-key-round class="h-6 w-6 shrink-0 text-zp" />
          <div class="min-w-0 flex-1">
            <h3 class="break-all text-base font-semibold text-primary">{{ current.name }}</h3>
            <code class="text-xs text-secondary">{{ current.masked }}</code>
          </div>
          <span class="shrink-0">{{ keyStates[keyState(current, now)] }}</span>
        </div>
        <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-4 break-all">
          <dt>所属用户</dt>
          <dd>{{ memberLabel(space, current.userId) }}</dd>
          <dt>创建时间</dt>
          <dd>{{ time(current.createdAt) }}</dd>
          <dt>有效期至</dt>
          <dd>{{ current.expiresAt ? time(current.expiresAt) : '长期有效' }}</dd>
          <dt>最近调用</dt>
          <dd>{{ time(current.lastUsedAt) }}</dd>
          <dt>存储源</dt>
          <dd>{{ storesLabel(space, current.grant, true) }}</dd>
          <template v-if="current.grant.operations.length"
            ><dt>附加授权</dt>
            <dd>
              {{ current.grant.operations.map((o) => operationNames[o] || o).join('、') }}
            </dd></template
          >
        </dl>
        <McpGrantDetails
          :space="space"
          :entry="current"
          :state="keyState(current, now)"
          :editable="editable"
          @edit="edit('permissions')"
        />
        <ZInfoCard v-if="!self" size="sm"
          >管理员可以停用或撤销密钥。只有所有者能重新启用、轮换密钥或修改授权。</ZInfoCard
        >
        <div class="divide-y divide-border-light border-y border-border-light">
          <button
            :disabled="!space.auditAvailable"
            class="zf-btn-action key-action disabled:cursor-not-allowed disabled:text-secondary"
            @click="showCalls"
          >
            <i-lucide-history />查看调用记录
            <ProBadge v-if="!space.auditAvailable" locked tier="max" />
          </button>
          <button v-if="editable" class="zf-btn-action key-action" @click="change('rotate')">
            <i-lucide-rotate-cw />轮换密钥
          </button>
          <button
            v-if="live(current, now) && (current.enabled || self)"
            class="zf-btn-action key-action"
            @click="change(current.enabled ? 'disable' : 'enable')"
          >
            <i-lucide-pause v-if="current.enabled" /><i-lucide-play v-else />{{
              current.enabled ? '停用密钥' : '启用密钥'
            }}
          </button>
          <button
            v-if="!current.revoked"
            class="zf-btn-action key-action text-danger"
            @click="change('revoke')"
          >
            <i-lucide-ban />撤销密钥
          </button>
        </div>
      </template>
    </div>
    <template #footer="{ close }">
      <p v-if="error && errorAt === 'scope'" class="mb-2 text-sm text-danger" role="alert">
        {{ error }}
      </p>
      <div class="zf-btn-row flex flex-wrap items-center justify-end gap-2">
        <span v-if="editing && draft" class="mr-auto text-xs text-secondary"
          >{{ draft.grant.allStorages ? '全部授权存储源' : storeCount + ' 个存储源' }} ·
          {{ toolCount }} 个工具</span
        >
        <el-button :disabled="busy" @click="close">{{
          secret ? '完成' : editing ? '取消' : '关闭'
        }}</el-button>
        <el-button v-if="secret && address" type="primary" @click="showGuide"
          >查看接入示例<i-lucide-arrow-right class="ml-1 h-4 w-4"
        /></el-button>
        <el-button
          v-if="editing"
          type="primary"
          :loading="busy"
          :disabled="permissionsOnly && !grantChanged"
          data-testid="mcp-key-save"
          @click="save"
          >{{ permissionsOnly ? '保存权限' : current ? '保存修改' : '创建密钥' }}</el-button
        >
        <el-button v-else-if="!secret && editable" type="primary" :disabled="busy" @click="edit()"
          >编辑密钥</el-button
        >
      </div>
    </template>
  </ZDialog>
</template>
<style scoped>
@media (min-width: 850px) {
  .key-editor {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }
}

.key-action {
  @apply flex min-h-12 w-full items-center gap-3 text-left hover:text-zp;
}
dt {
  @apply text-secondary;
}
</style>
