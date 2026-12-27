<template>
  <ZDialog
    v-model="visible"
    :form-data="newBatchForm"
    :title="dialogTitle"
    :icon="TicketIcon"
    :before-close="
      (done) => {
        if (!generating) done()
      }
    "
    size="xxl"
    layout="flush"
    append-to-body
    dialog-class="zf-dialog-max-w-95 zf-dialog-max-h-90"
    :show-footer="false"
  >
    <div v-if="!activeBatch" class="zf-invite-manager">
      <transition name="el-zoom-in-top" @after-enter="focusFirstInput">
        <section v-if="showCreateForm" class="px-5 py-5 sm:px-8 sm:py-6">
          <div class="mb-4 flex items-center justify-between">
            <h3 class="text-base font-semibold text-primary">新建批次</h3>
            <el-button link :disabled="generating" @click="collapseForm">
              收起<ChevronUpIcon class="ml-1 size-4" aria-hidden="true" />
            </el-button>
          </div>
          <el-form
            ref="createFormRef"
            :model="newBatchForm"
            :rules="createRules"
            :disabled="generating"
            size="large"
            label-position="top"
            require-asterisk-position="right"
            scroll-to-error
            class="zf-dialog-form"
            @submit.prevent="confirmCreateBatch"
          >
            <div class="zf-invite-fields">
              <el-form-item label="批次名称" prop="name">
                <el-input
                  ref="nameInputRef"
                  v-model.trim="newBatchForm.name"
                  placeholder="如：夏季活动"
                />
              </el-form-item>
              <el-form-item label="生成数量" prop="count">
                <el-input-number
                  v-model="newBatchForm.count"
                  :min="1"
                  :max="1000"
                  :precision="0"
                  :controls="false"
                  align="left"
                  class="!w-full"
                >
                  <template #suffix>个</template>
                </el-input-number>
              </el-form-item>
              <el-form-item label="单码使用次数" prop="maxUsesPerCode">
                <el-input-number
                  v-model="newBatchForm.maxUsesPerCode"
                  :min="1"
                  :max="100"
                  :precision="0"
                  :controls="false"
                  align="left"
                  class="!w-full"
                >
                  <template #suffix>次</template>
                </el-input-number>
              </el-form-item>
              <el-form-item label="到期时间" prop="expiresAt">
                <el-date-picker
                  v-model="newBatchForm.expiresAt"
                  type="datetime"
                  :disabled-date="disablePastDate"
                  :popper-options="{
                    modifiers: [
                      {
                        name: 'preventOverflow',
                        options: { padding: 8, altAxis: true, tether: false },
                      },
                    ],
                  }"
                  :popper-style="{
                    maxHeight: 'calc(100dvh - 16px)',
                    maxWidth: 'calc(100vw - 16px)',
                    overflow: 'auto',
                  }"
                  placeholder="留空则永不过期"
                  class="[--el-date-editor-width:100%]"
                />
              </el-form-item>
              <el-form-item label="备注" prop="remark">
                <el-input v-model="newBatchForm.remark" placeholder="选填" />
              </el-form-item>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2 text-sm text-secondary" aria-live="polite">
                <UserGroupIcon class="size-5 text-zp" aria-hidden="true" />
                本批次最多可注册
                <strong class="text-lg font-semibold tabular-nums text-zp">{{
                  batchCapacity
                }}</strong>
                次
              </div>
              <div class="zf-btn-row ml-auto flex items-center gap-2">
                <el-button text @click="cancelCreate">取消</el-button>
                <el-button
                  type="primary"
                  native-type="submit"
                  :icon="PlusIcon"
                  :loading="generating"
                  >生成邀请码</el-button
                >
              </div>
            </div>
          </el-form>
        </section>
      </transition>

      <div
        class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border-light px-5 py-3 sm:px-8"
        :class="showCreateForm && 'border-t bg-zf-tile sm:py-4'"
      >
        <div class="flex items-center gap-2">
          <h3 class="text-base font-semibold text-primary">批次列表</h3>
          <span
            class="rounded-zf-sm bg-border-light px-2 py-0.5 text-xs font-semibold text-regular"
            >{{ batchesReady ? batches.length : '—' }}</span
          >
        </div>
        <el-button
          v-if="!showCreateForm"
          ref="createButton"
          class="order-last ml-auto max-sm:order-none"
          type="primary"
          :icon="PlusIcon"
          :loading="generating"
          @click="showCreateForm = true"
          >新建批次</el-button
        >
        <div
          class="flex items-center gap-1.5 text-sm text-secondary"
          :class="showCreateForm ? 'ml-auto' : 'max-sm:w-full'"
        >
          剩余可注册
          <strong class="text-lg font-semibold tabular-nums text-zp">{{
            availableUses ?? '—'
          }}</strong>
          次
        </div>
      </div>
      <ListLoadError
        v-if="batchError"
        class="mx-5 my-4 sm:mx-8"
        :message="batchError"
        :has-data="batches.length > 0"
        :retrying="loadingBatches"
        @retry="loadBatches"
      />
      <InviteBatchTable
        v-if="!batchError || batches.length"
        :batches="batches"
        :loading="loadingBatches"
        :disabled="!!batchError || generating"
        :pending="pendingBatches"
        :now="now.getTime()"
        @toggle="changeBatchEnabled"
        @view="activeBatch = $event"
        @remove="deleteBatch"
      />
    </div>

    <div v-else class="space-y-4 px-5 py-5 sm:px-8">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <el-button :icon="ArrowLeftIcon" @click="activeBatch = null">返回批次列表</el-button>
        <div class="zf-btn-row flex items-center gap-2">
          <el-button :disabled="!codes.length" @click="copyAllCodes">复制全部</el-button>
          <el-button :disabled="!codes.length" @click="downloadCsv">导出 CSV</el-button>
        </div>
      </div>

      <ListLoadError
        v-if="codesError"
        :message="codesError"
        :has-data="false"
        @retry="retryCodes"
      />
      <el-table
        v-else
        v-loading="loadingCodes"
        :data="codes"
        :empty-text="loadingCodes ? '正在加载邀请码…' : '暂无邀请码'"
        size="default"
        max-height="450"
      >
        <InviteCodeColumn label="邀请码" min-width="220">
          <template #default="{ row }">
            <div class="flex items-center gap-2">
              <span class="break-all font-mono text-sm">{{ row.code || row.maskedCode }}</span>
              <ZCopyButton :text="row.code || row.maskedCode" label="邀请码" />
            </div>
          </template>
        </InviteCodeColumn>
        <InviteCodeColumn label="使用情况" width="110" align="center">
          <template #default="{ row }">
            <el-button
              v-if="row.usedCount > 0"
              link
              type="primary"
              size="small"
              @click="viewUsages(row)"
            >
              {{ row.usedCount }} / {{ row.maxUses }} 次
            </el-button>
            <span v-else class="text-xs text-secondary">0 / {{ row.maxUses }}</span>
          </template>
        </InviteCodeColumn>
        <InviteCodeColumn label="状态" width="180" align="center">
          <template #default="{ row }">
            <div class="flex flex-wrap items-center justify-center gap-2">
              <ZStatusBadge v-if="row.exhausted" size="sm">已耗尽</ZStatusBadge>
              <el-switch
                v-else
                :model-value="!row.revoked"
                aria-label="启用邀请码"
                :width="52"
                active-text="启用"
                inactive-text="撤销"
                inline-prompt
                size="small"
                @change="changeCodeRevoked(row, !$event)"
              />
              <ZStatusBadge
                v-if="activeBatch && isInviteBatchExpired(activeBatch, now.getTime())"
                size="sm"
                type="danger"
                >已过期</ZStatusBadge
              >
              <ZStatusBadge v-else-if="activeBatch && !activeBatch.enabled" size="sm"
                >批次已停用</ZStatusBadge
              >
            </div>
          </template>
        </InviteCodeColumn>
        <InviteCodeColumn prop="lastUsedAt" label="最近使用" width="160">
          <template #default="{ row }">
            <span class="text-xs">{{ row.lastUsedAt || '未使用' }}</span>
          </template>
        </InviteCodeColumn>
        <InviteCodeColumn label="操作" width="88" align="right" fixed="right">
          <template #default="{ row }">
            <el-popconfirm
              title="确定删除该邀请码？相关使用记录将一并删除。"
              confirm-button-text="删除"
              confirm-button-type="danger"
              cancel-button-text="取消"
              width="240"
              @confirm="deleteCode(row)"
            >
              <template #reference>
                <button
                  type="button"
                  class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
                >
                  <TrashIcon aria-hidden="true" />删除
                </button>
              </template>
            </el-popconfirm>
          </template>
        </InviteCodeColumn>
      </el-table>
    </div>

    <ZDialog
      v-model="plainCodesVisible"
      close-on-click-modal
      title="邀请码已生成"
      size="md"
      append-to-body
      dialog-class="zf-dialog-max-w-95"
    >
      <ZInfoCard type="success" size="sm" class="mb-4">
        邀请码已保存，关闭后仍可在批次列表中查看脱敏列表。
      </ZInfoCard>
      <el-input :model-value="plainCodes.join('\n')" type="textarea" :rows="12" readonly />
      <template #footer>
        <el-button @click="copyPlainCodes">复制全部明文</el-button>
        <el-button type="primary" @click="downloadPlainCodes">下载 CSV</el-button>
      </template>
    </ZDialog>

    <ZDrawer
      v-model="usagesVisible"
      close-on-click-modal
      :title="`${currentInviteCode} · 使用记录`"
      size="md"
      append-to-body
    >
      <ListLoadError
        v-if="usagesError"
        :message="usagesError"
        :has-data="false"
        @retry="retryUsages"
      />
      <el-table
        v-else
        v-loading="loadingUsages"
        :data="usages"
        border
        :empty-text="loadingUsages ? '正在加载使用记录…' : '暂无使用记录'"
      >
        <InviteUsageColumn label="用户" min-width="160">
          <template #default="{ row }">
            <router-link
              v-if="row.userExists"
              :to="`/admin/user-edit/${row.userId}`"
              class="font-medium text-zp hover:underline"
            >
              {{ formatInviteUser(row) }}
            </router-link>
            <span v-else class="text-secondary">用户已删除（ID: {{ row.userId }}）</span>
          </template>
        </InviteUsageColumn>
        <InviteUsageColumn prop="email" label="注册邮箱" min-width="180">
          <template #default="{ row }">{{ row.email || '-' }}</template>
        </InviteUsageColumn>
        <InviteUsageColumn label="使用时间" width="160">
          <template #default="{ row }">{{ serverTimeToLocal(row.usedAt) || '-' }}</template>
        </InviteUsageColumn>
      </el-table>
    </ZDrawer>
  </ZDialog>
</template>

<script setup lang="ts">
import ListLoadError from '~/components/common/ListLoadError.vue'
import { getErrorMessage } from '~/utils/http-error'
import { ElTableColumn as TableColumn } from 'element-plus'
import type { ButtonInstance, FormInstance, InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import {
  deleteInviteBatchReq,
  deleteInviteCodeReq,
  generateInviteBatchReq,
  loadInviteBatchesReq,
  loadInviteCodesReq,
  loadInviteUsagesReq,
  updateInviteBatchEnabledReq,
  updateInviteCodeRevokedReq,
  type InviteBatchVO,
  type InviteCodeVO,
  type InviteUsageVO,
} from '~/api/admin/admin-registration'
import { copyToClipboard } from '~/utils'
import { formatServerTime, serverTimeToLocal } from '~/utils/server-time'
import { useInviteRows } from './useInviteRows'
import { useNow } from '@vueuse/core'
import {
  countAvailableInviteUses,
  isInviteBatchExpired,
  inviteCodeStatus,
} from '~/utils/registration-invite'
import ZCopyButton from '~/components/ZCopyButton.vue'
import { buildCsvBlob, downloadBlob } from '~/utils/download'
import InviteBatchTable from './InviteBatchTable.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import PlusIcon from '~icons/heroicons/plus'
import ChevronUpIcon from '~icons/heroicons/chevron-up'
import TicketIcon from '~icons/heroicons/ticket'
import UserGroupIcon from '~icons/heroicons/user-group'
import TrashIcon from '~icons/heroicons/trash'
import ArrowLeftIcon from '~icons/heroicons/arrow-left'

const visible = defineModel<boolean>('modelValue', { default: false })
const emit = defineEmits<{
  (e: 'batchesUpdated', count: number | null): void
}>()

const toast = useToast()
const now = useNow({ interval: 1000 })

const activeBatch = ref<InviteBatchVO | null>(null)
const showCreateForm = ref(false)
const nameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => nameInputRef.value,
  () => visible.value && showCreateForm.value && !activeBatch.value
)

const batches = ref<InviteBatchVO[]>([])
const loadingBatches = ref(false)
const batchesReady = ref(false)
const batchError = ref('')
let batchRequest = 0
onScopeDispose(() => {
  batchRequest++
})
const generating = ref(false)
const createFormRef = ref<FormInstance>()
const createButton = ref<ButtonInstance>()
const pendingBatches = reactive(new Set<number>())

const {
  rows: codes,
  loading: loadingCodes,
  loadError: codesError,
  retry: retryCodes,
} = useInviteRows(() => activeBatch.value?.id, loadInviteCodesReq)

const plainCodesVisible = ref(false)
const plainCodes = ref<string[]>([])

const usagesVisible = ref(false)
const selectedCode = ref<InviteCodeVO | null>(null)
const currentInviteCode = computed(() => selectedCode.value?.code || selectedCode.value?.maskedCode)
const {
  rows: usages,
  loading: loadingUsages,
  loadError: usagesError,
  retry: retryUsages,
} = useInviteRows(
  () => (usagesVisible.value ? selectedCode.value?.id : undefined),
  loadInviteUsagesReq
)
watch(
  activeBatch,
  () => {
    usagesVisible.value = false
    selectedCode.value = null
  },
  { flush: 'sync' }
)

const defaultBatch = () => ({
  name: `邀请码批次 ${new Date().toLocaleDateString()}`,
  count: 10,
  maxUsesPerCode: 1,
  expiresAt: null as Date | null,
  remark: '',
})

const newBatchForm = reactive(defaultBatch())
const batchCapacity = computed(() =>
  newBatchForm.count && newBatchForm.maxUsesPerCode
    ? newBatchForm.count * newBatchForm.maxUsesPerCode
    : '—'
)

const collapseForm = async () => {
  showCreateForm.value = false
  await nextTick()
  createButton.value?.ref?.focus()
}

const cancelCreate = () => {
  Object.assign(newBatchForm, defaultBatch())
  collapseForm()
}

const disablePastDate = (date: Date) => date.getTime() < new Date().setHours(0, 0, 0, 0)

const createRules = {
  name: [{ required: true, message: '请输入批次名称', trigger: 'blur' }],
  count: [{ required: true, message: '请输入生成数量', trigger: 'blur' }],
  maxUsesPerCode: [{ required: true, message: '请输入单码使用次数', trigger: 'blur' }],
  expiresAt: [
    {
      validator: (_rule: unknown, value: Date | null, callback: (error?: Error) => void) => {
        if (!value || value.getTime() > Date.now()) {
          callback()
          return
        }
        callback(new Error('过期时间必须晚于当前时间'))
      },
      trigger: 'change',
    },
  ],
}

const availableUses = computed(() =>
  batchesReady.value ? countAvailableInviteUses(batches.value, now.value.getTime()) : null
)
watch(availableUses, (count) => emit('batchesUpdated', count))

const dialogTitle = computed(() => {
  if (activeBatch.value) {
    return `${activeBatch.value?.name || '邀请码'} · 邀请码明细`
  }
  return '邀请码管理'
})

const loadBatches = async () => {
  const request = ++batchRequest
  loadingBatches.value = true
  try {
    const res = await loadInviteBatchesReq()
    if (request !== batchRequest) return
    batches.value = res.data
    batchesReady.value = true
    batchError.value = ''
  } catch (err) {
    if (request !== batchRequest) return
    batchesReady.value = false
    batchError.value = getErrorMessage(err, '邀请码批次读取失败')
  } finally {
    if (request === batchRequest) loadingBatches.value = false
  }
}

const changeBatchEnabled = async (batch: InviteBatchVO) => {
  if (pendingBatches.has(batch.id)) return
  pendingBatches.add(batch.id)
  const enabled = !batch.enabled
  try {
    await updateInviteBatchEnabledReq(batch.id, enabled)
    const current = batches.value.find((item) => item.id === batch.id)
    if (current) current.enabled = enabled
    toast.success(enabled ? '批次已启用' : '批次已停用')
  } catch {
    // 请求层已提示失败，开关继续显示已保存的状态。
  } finally {
    pendingBatches.delete(batch.id)
  }
}

const confirmCreateBatch = async () => {
  if (!(await createFormRef.value?.validate().catch(() => false)) || generating.value) return
  generating.value = true
  try {
    const res = await generateInviteBatchReq({
      ...newBatchForm,
      expiresAt: newBatchForm.expiresAt ? formatServerTime(newBatchForm.expiresAt) : null,
    })
    plainCodes.value = res.data?.codes || []
    showCreateForm.value = false
    plainCodesVisible.value = true
    toast.success(`成功生成批次「${newBatchForm.name}」`)
    Object.assign(newBatchForm, defaultBatch())
    await loadBatches()
  } catch {
    // 请求层已提示失败，保留输入以便重试。
  } finally {
    generating.value = false
  }
}

const deleteBatch = async (batch: InviteBatchVO) => {
  try {
    await deleteInviteBatchReq(batch.id)
    toast.success(`已删除批次「${batch.name}」`)
    await loadBatches()
  } catch (err) {
    console.error('[InviteAssetDialog] 删除批次失败:', err)
  }
}

const changeCodeRevoked = async (code: InviteCodeVO, revoked: boolean) => {
  try {
    await updateInviteCodeRevokedReq(code.id, revoked)
    code.revoked = revoked
    toast.success(revoked ? '邀请码已撤销' : '邀请码已恢复')
    await loadBatches()
  } catch (err) {
    console.error('[InviteAssetDialog] 更改邀请码撤销状态失败:', err)
  }
}

const deleteCode = async (code: InviteCodeVO) => {
  try {
    await deleteInviteCodeReq(code.id)
    codes.value = codes.value.filter((c) => c.id !== code.id)
    toast.success('邀请码已删除')
    await loadBatches()
  } catch (err) {
    console.error('[InviteAssetDialog] 删除邀请码失败:', err)
  }
}

const viewUsages = (code: InviteCodeVO) => {
  selectedCode.value = code
  usagesVisible.value = true
}

const formatInviteUser = (usage: InviteUsageVO) => {
  if (!usage.nickname || usage.nickname === usage.username) return usage.username || '-'
  if (!usage.username) return usage.nickname
  return `${usage.nickname}（${usage.username}）`
}

const copyAllCodes = async () => {
  const text = codes.value.map((c) => c.code || c.maskedCode).join('\n')
  await copyToClipboard(text, '全部邀请码已复制')
}

const copyPlainCodes = async () => {
  await copyToClipboard(plainCodes.value.join('\n'), '邀请码已复制')
}

const downloadPlainCodes = () => {
  downloadBlob(
    buildCsvBlob(
      ['邀请码'],
      plainCodes.value.map((code) => [code])
    ),
    `zfile-invite-codes-${Date.now()}.csv`
  )
}

const downloadCsv = () => {
  const batch = activeBatch.value
  if (!batch) return
  const headers = ['邀请码', '已使用次数', '最大可用次数', '状态', '最近使用时间']
  const rows = codes.value.map((c) => {
    const codeVal = c.code || c.maskedCode
    const statusText = inviteCodeStatus(c, batch, now.value.getTime())
    const lastUsed = serverTimeToLocal(c.lastUsedAt) || '未使用'
    return [codeVal, c.usedCount, c.maxUses, statusText, lastUsed]
  })
  downloadBlob(
    buildCsvBlob(headers, rows),
    `zfile-batch-${activeBatch.value?.name || 'codes'}-${Date.now()}.csv`
  )
}

watch(visible, (val) => {
  activeBatch.value = null
  if (val) {
    showCreateForm.value = false
    Object.assign(newBatchForm, defaultBatch())
    loadBatches()
  }
})

onMounted(() => {
  loadBatches()
})

const InviteCodeColumn = TableColumn<InviteCodeVO>
const InviteUsageColumn = TableColumn<InviteUsageVO>
</script>

<style scoped>
.zf-invite-manager {
  container: invite / inline-size;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}

.zf-invite-fields {
  @apply grid grid-cols-2 gap-x-4 gap-y-6;
}

.zf-invite-fields > :is(:first-child, :nth-child(4), :last-child) {
  grid-column: 1 / -1;
}

@container invite (min-width: 640px) {
  .zf-invite-fields {
    grid-template-columns: 2fr 1fr 1fr;
  }

  .zf-invite-fields > :is(:first-child, :nth-child(4)) {
    grid-column: auto;
  }

  .zf-invite-fields > :last-child {
    grid-column: span 2;
  }
}

@container invite (min-width: 1040px) {
  .zf-invite-fields {
    grid-template-columns: 1.06fr 9rem 9.5rem 15rem 1fr;
  }

  .zf-invite-fields > :last-child {
    grid-column: auto;
  }
}
</style>
