<template>
  <ZDialog
    v-model="visible"
    :form-data="showCreateForm ? newBatchForm : undefined"
    :title="dialogTitle"
    size="xl"
    append-to-body
    dialog-class="zf-dialog-max-w-95"
    :show-footer="false"
  >
    <div v-if="currentView === 'batches'" class="space-y-4">
      <ZSettingItem compact class="flex-wrap">
        <template #description>
          当前共 <strong class="font-mono text-primary">{{ batches.length }}</strong> 个批次，
          可用邀请码余量
          <strong class="font-mono text-warning">{{ availableCodesCount }}</strong> 个
        </template>
        <el-button
          type="primary"
          :icon="showCreateForm ? ChevronUpIcon : PlusIcon"
          @click="showCreateForm = !showCreateForm"
        >
          {{ showCreateForm ? '收起表单' : '新建批次' }}
        </el-button>
      </ZSettingItem>

      <transition name="el-zoom-in-top" @after-enter="focusFirstInput">
        <div v-if="showCreateForm" class="space-y-3 rounded-zf-md border border-zp/30 bg-zp/5 p-4">
          <div class="flex items-center justify-between text-xs font-bold text-zp">
            <span>新建邀请码批次</span>
            <el-button size="small" text @click="showCreateForm = false">取消</el-button>
          </div>
          <el-form
            ref="createFormRef"
            :model="newBatchForm"
            :rules="createRules"
            label-position="top"
            class="zf-dialog-form"
          >
            <div class="grid grid-cols-1 gap-x-3 gap-y-5 sm:grid-cols-3">
              <el-form-item label="批次名称" prop="name">
                <el-input
                  ref="nameInputRef"
                  v-model.trim="newBatchForm.name"
                  placeholder="如：2026 夏季活动"
                />
              </el-form-item>
              <el-form-item label="生成数量" prop="count">
                <el-input-number
                  v-model="newBatchForm.count"
                  :min="1"
                  :max="1000"
                  :controls="false"
                  align="left"
                  class="!w-full"
                />
              </el-form-item>
              <el-form-item label="单码使用次数" prop="maxUsesPerCode">
                <el-input-number
                  v-model="newBatchForm.maxUsesPerCode"
                  :min="1"
                  :max="100"
                  :controls="false"
                  align="left"
                  class="!w-full"
                />
              </el-form-item>
            </div>
            <div class="grid grid-cols-1 gap-x-3 gap-y-5 sm:grid-cols-2">
              <el-form-item label="到期时间" prop="expiresAt">
                <el-date-picker
                  v-model="newBatchForm.expiresAt"
                  type="datetime"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  :disabled-date="disablePastDate"
                  placeholder="留空表示永不过期"
                  class="[--el-date-editor-width:100%]"
                />
              </el-form-item>
              <el-form-item label="备注说明" prop="remark">
                <el-input
                  v-model="newBatchForm.remark"
                  placeholder="用于管理员标记此批次用途（选填）"
                />
              </el-form-item>
            </div>
            <div class="flex justify-end">
              <el-button type="primary" :loading="generating" @click="confirmCreateBatch">
                立即生成
              </el-button>
            </div>
          </el-form>
        </div>
      </transition>

      <el-table v-loading="loadingBatches" :data="batches" border size="small" max-height="450">
        <InviteBatchColumn prop="name" label="批次名称" min-width="170" />
        <InviteBatchColumn prop="remark" label="备注" min-width="130" show-overflow-tooltip />
        <InviteBatchColumn label="消耗进度" width="150">
          <template #default="{ row }">
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span>已用 {{ row.usedCount }}</span>
                <span class="text-secondary">总 {{ row.maxUseCount }}</span>
              </div>
              <el-progress
                :percentage="
                  row.maxUseCount > 0
                    ? Math.min(100, Math.round((row.usedCount / row.maxUseCount) * 100))
                    : 0
                "
                :show-text="false"
                :status="row.usedCount >= row.maxUseCount ? 'exception' : undefined"
              />
            </div>
          </template>
        </InviteBatchColumn>
        <InviteBatchColumn label="单码使用次数" prop="maxUsesPerCode" width="110" align="center" />
        <InviteBatchColumn label="到期时间" width="160">
          <template #default="{ row }">
            <span v-if="row.expiresAt" class="font-mono text-xs">{{ row.expiresAt }}</span>
            <ZStatusBadge v-else size="sm">永不过期</ZStatusBadge>
          </template>
        </InviteBatchColumn>
        <InviteBatchColumn label="状态" width="160" align="center">
          <template #default="{ row }">
            <div class="flex flex-wrap items-center justify-center gap-2">
              <ZStatusBadge v-if="row.exhausted" size="sm">已耗尽</ZStatusBadge>
              <el-switch
                v-else
                v-model="row.enabled"
                size="small"
                :aria-label="`启用批次 ${row.name}`"
                @change="changeBatchEnabled(row)"
              />
              <ZStatusBadge v-if="isInviteBatchExpired(row, now.getTime())" size="sm" type="danger"
                >已过期</ZStatusBadge
              >
            </div>
          </template>
        </InviteBatchColumn>
        <InviteBatchColumn label="操作" width="150" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              link
              type="primary"
              size="small"
              :icon="EyeIcon"
              @click="drillDownToCodes(row)"
            >
              查看码
            </el-button>
            <el-popconfirm
              title="确定删除该批次？其中邀请码与使用记录将一并删除。"
              confirm-button-text="删除"
              confirm-button-type="danger"
              cancel-button-text="取消"
              width="240"
              @confirm="deleteBatch(row)"
            >
              <template #reference>
                <el-button link type="danger" size="small" :icon="TrashIcon">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </InviteBatchColumn>
      </el-table>
    </div>

    <div v-else-if="currentView === 'codes'" class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div class="flex items-center gap-2">
          <el-button :icon="ArrowLeftIcon" @click="currentView = 'batches'">
            返回批次列表
          </el-button>
          <span class="text-secondary">/</span>
          <span class="text-sm font-bold text-primary"> {{ activeBatch?.name }} · 邀请码明细 </span>
        </div>
        <div class="flex items-center gap-2">
          <el-button @click="copyAllCodes">复制全部</el-button>
          <el-button @click="downloadCsv">导出 CSV</el-button>
        </div>
      </div>

      <el-table v-loading="loadingCodes" :data="codes" border size="small" max-height="450">
        <InviteCodeColumn label="邀请码" min-width="220">
          <template #default="{ row }">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono text-xs">{{ row.code || row.maskedCode }}</span>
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
        <InviteCodeColumn label="操作" width="90" align="center" fixed="right">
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
                <el-button link type="danger" size="small" :icon="TrashIcon">删除</el-button>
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
      <el-table v-loading="loadingUsages" :data="usages" border empty-text="暂无使用记录">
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
          <template #default="{ row }">{{ formatInviteUsedAt(row.usedAt) }}</template>
        </InviteUsageColumn>
      </el-table>
    </ZDrawer>
  </ZDialog>
</template>

<script setup lang="ts">
import { ElTableColumn as TableColumn } from 'element-plus'
import type { InputInstance } from 'element-plus'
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
import { copyToClipboard, formatLocalDateTime } from '~/utils'
import { useNow } from '@vueuse/core'
import {
  countAvailableInviteUses,
  isInviteBatchExpired,
  inviteCodeStatus,
} from '~/utils/registration-invite'
import ZCopyButton from '~/components/ZCopyButton.vue'
import { buildCsvBlob, downloadBlob } from '~/utils/download'
import ZSettingItem from '~/components/ZSettingItem.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import PlusIcon from '~icons/heroicons/plus'
import ChevronUpIcon from '~icons/heroicons/chevron-up'
import EyeIcon from '~icons/heroicons/eye'
import TrashIcon from '~icons/heroicons/trash'
import ArrowLeftIcon from '~icons/heroicons/arrow-left'

const visible = defineModel<boolean>('modelValue', { default: false })
const emit = defineEmits<{
  (e: 'batchesUpdated', count: number): void
}>()

const toast = useToast()
const now = useNow({ interval: 1000 })

const currentView = ref<'batches' | 'codes'>('batches')
const showCreateForm = ref(false)
const nameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => nameInputRef.value,
  () => visible.value && showCreateForm.value && currentView.value === 'batches'
)

const batches = ref<InviteBatchVO[]>([])
const loadingBatches = ref(false)
const generating = ref(false)
const createFormRef = ref()

const activeBatch = ref<InviteBatchVO | null>(null)
const codes = ref<InviteCodeVO[]>([])
const loadingCodes = ref(false)

const plainCodesVisible = ref(false)
const plainCodes = ref<string[]>([])

const usagesVisible = ref(false)
const loadingUsages = ref(false)
const usages = ref<InviteUsageVO[]>([])
const currentInviteCode = ref('')

const newBatchForm = reactive({
  name: '',
  count: 10,
  maxUsesPerCode: 1,
  expiresAt: null as string | null,
  remark: '',
})

const disablePastDate = (date: Date) => date.getTime() < new Date().setHours(0, 0, 0, 0)

const createRules = {
  name: [{ required: true, message: '请输入批次名称', trigger: 'blur' }],
  count: [{ required: true, message: '请输入生成数量', trigger: 'blur' }],
  maxUsesPerCode: [{ required: true, message: '请输入单码使用次数', trigger: 'blur' }],
  expiresAt: [
    {
      validator: (_rule: unknown, value: string | null, callback: (error?: Error) => void) => {
        if (!value || new Date(value.replace(' ', 'T')).getTime() > Date.now()) {
          callback()
          return
        }
        callback(new Error('过期时间必须晚于当前时间'))
      },
      trigger: 'change',
    },
  ],
}

const availableCodesCount = computed(() =>
  countAvailableInviteUses(batches.value, now.value.getTime())
)
watch(availableCodesCount, (count) => emit('batchesUpdated', count))

const dialogTitle = computed(() => {
  if (currentView.value === 'codes') {
    return `${activeBatch.value?.name || '邀请码'} · 明细列表`
  }
  return '邀请码管理'
})

const loadBatches = async () => {
  loadingBatches.value = true
  try {
    const res = await loadInviteBatchesReq()
    batches.value = res.data || []
    emit('batchesUpdated', availableCodesCount.value)
  } catch (err) {
    console.error('[InviteAssetDialog] 加载邀请码批次失败:', err)
  } finally {
    loadingBatches.value = false
  }
}

const changeBatchEnabled = async (batch: InviteBatchVO) => {
  try {
    await updateInviteBatchEnabledReq(batch.id, batch.enabled)
    toast.success(batch.enabled ? '批次已启用' : '批次已停用')
    emit('batchesUpdated', availableCodesCount.value)
  } catch {
    batch.enabled = !batch.enabled
  }
}

const drillDownToCodes = async (batch: InviteBatchVO) => {
  activeBatch.value = batch
  currentView.value = 'codes'
  loadingCodes.value = true
  codes.value = []
  try {
    const res = await loadInviteCodesReq(batch.id)
    codes.value = res.data || []
  } catch (err) {
    console.error('[InviteAssetDialog] 加载批次邀请码明细失败:', err)
  } finally {
    loadingCodes.value = false
  }
}

const confirmCreateBatch = async () => {
  if (!(await createFormRef.value?.validate().catch(() => false))) return
  generating.value = true
  try {
    const res = await generateInviteBatchReq({ ...newBatchForm })
    plainCodes.value = res.data?.codes || []
    showCreateForm.value = false
    plainCodesVisible.value = true
    toast.success(`成功生成批次「${newBatchForm.name}」`)
    await loadBatches()
  } catch (err) {
    console.error('[InviteAssetDialog] 生成邀请码批次失败:', err)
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

const viewUsages = async (code: InviteCodeVO) => {
  currentInviteCode.value = code.code || code.maskedCode
  usagesVisible.value = true
  loadingUsages.value = true
  usages.value = []
  try {
    const res = await loadInviteUsagesReq(code.id)
    usages.value = res.data || []
  } catch (err) {
    console.error('[InviteAssetDialog] 获取邀请码使用记录失败:', err)
  } finally {
    loadingUsages.value = false
  }
}

const formatInviteUser = (usage: InviteUsageVO) => {
  if (!usage.nickname || usage.nickname === usage.username) return usage.username || '-'
  if (!usage.username) return usage.nickname
  return `${usage.nickname}（${usage.username}）`
}

const formatInviteUsedAt = (usedAt: string) => formatLocalDateTime(new Date(usedAt)) || '-'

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
    const lastUsed = c.lastUsedAt || '未使用'
    return [codeVal, c.usedCount, c.maxUses, statusText, lastUsed]
  })
  downloadBlob(
    buildCsvBlob(headers, rows),
    `zfile-batch-${activeBatch.value?.name || 'codes'}-${Date.now()}.csv`
  )
}

watch(visible, (val) => {
  if (val) {
    currentView.value = 'batches'
    showCreateForm.value = false
    newBatchForm.name = `邀请码批次 ${new Date().toLocaleDateString()}`
    newBatchForm.count = 10
    newBatchForm.maxUsesPerCode = 1
    newBatchForm.expiresAt = null
    newBatchForm.remark = ''
    loadBatches()
  }
})

onMounted(() => {
  loadBatches()
})

const InviteBatchColumn = TableColumn<InviteBatchVO>
const InviteCodeColumn = TableColumn<InviteCodeVO>
const InviteUsageColumn = TableColumn<InviteUsageVO>
</script>
