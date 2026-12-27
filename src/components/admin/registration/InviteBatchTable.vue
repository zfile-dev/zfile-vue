<template>
  <DefineStatus v-slot="{ row }">
    <div class="flex shrink-0 items-center gap-2 text-xs">
      <el-switch
        v-if="!row.exhausted"
        :model-value="row.enabled"
        :style="
          expired(row) ? { '--el-switch-on-color': 'var(--el-text-color-placeholder)' } : undefined
        "
        :disabled="disabled"
        :loading="pending.has(row.id)"
        :aria-label="`启用批次 ${row.name}`"
        size="small"
        @change="emit('toggle', row)"
      />
      <el-tooltip v-if="expired(row)" content="已过期的批次无法注册，不计入剩余次数。">
        <span class="text-danger">已过期</span>
      </el-tooltip>
      <span v-else-if="row.exhausted" class="text-secondary">已耗尽</span>
      <span v-else-if="!row.enabled" class="text-secondary">已停用</span>
      <span v-else>启用中</span>
    </div>
  </DefineStatus>

  <DefineActions v-slot="{ row }">
    <div class="zf-admin-row-actions shrink-0 gap-1">
      <button
        type="button"
        class="zf-btn-action zf-admin-row-action zf-admin-row-action--primary"
        :disabled="pending.has(row.id)"
        @click="emit('view', row)"
      >
        <EyeIcon aria-hidden="true" />查看码
      </button>
      <el-popconfirm
        :title="`确定删除批次「${row.name}」（#${row.id}）？其中邀请码与使用记录将一并删除。`"
        confirm-button-text="删除"
        confirm-button-type="danger"
        cancel-button-text="取消"
        width="240"
        @confirm="emit('remove', row)"
      >
        <template #reference>
          <button
            type="button"
            class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
            :aria-label="`删除批次 ${row.name}`"
            :disabled="disabled || pending.has(row.id)"
          >
            <TrashIcon aria-hidden="true" />删除
          </button>
        </template>
      </el-popconfirm>
    </div>
  </DefineActions>

  <DefineUsage v-slot="{ row }">
    <div class="space-y-1 text-xs tabular-nums text-secondary">
      <div class="flex items-center justify-between gap-2">
        <span
          ><strong class="font-semibold text-primary">{{ row.usedCount }}</strong> /
          {{ row.maxUseCount }} 次</span
        >
        <span>{{ percentage(row) }}%</span>
      </div>
      <el-progress
        :percentage="percentage(row)"
        :show-text="false"
        :stroke-width="5"
        :color="
          row.enabled && !row.exhausted && !expired(row)
            ? undefined
            : 'var(--el-text-color-placeholder)'
        "
      />
    </div>
  </DefineUsage>

  <div class="zf-invite-table">
    <ElTablePlus
      v-loading="loading"
      :card-below="1040"
      :data="batches"
      size="default"
      max-height="450"
    >
      <BatchColumn label="批次名称 / 备注" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <div class="truncate font-semibold leading-5 text-primary">{{ row.name }}</div>
          <div v-if="row.remark" class="mt-1 truncate text-xs text-secondary">{{ row.remark }}</div>
        </template>
      </BatchColumn>
      <BatchColumn label="邀请码" width="100">
        <template #default="{ row }">{{ row.codeCount }} 个</template>
      </BatchColumn>
      <BatchColumn label="单码上限" width="104">
        <template #default="{ row }">{{ row.maxUsesPerCode }} 次</template>
      </BatchColumn>
      <BatchColumn label="已用 / 总次数" min-width="176">
        <template #default="{ row }">
          <div class="max-w-40"><Usage :row="row" /></div>
        </template>
      </BatchColumn>
      <BatchColumn label="到期时间" width="192">
        <template #default="{ row }">
          <span v-if="row.expiresAt" class="tabular-nums">{{
            serverTimeToLocal(row.expiresAt)
          }}</span>
          <span v-else class="text-secondary">永不过期</span>
        </template>
      </BatchColumn>
      <BatchColumn label="状态" width="116">
        <template #default="{ row }"><Status :row="row" /></template>
      </BatchColumn>
      <BatchColumn label="操作" width="160" align="right">
        <template #default="{ row }"><Actions :row="row" /></template>
      </BatchColumn>
      <template #record="{ index }">
        <div class="space-y-3 text-sm">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 break-all">
              <div class="font-semibold text-primary">{{ batches[index].name }}</div>
              <p v-if="batches[index].remark" class="mt-1 text-xs text-secondary">
                {{ batches[index].remark }}
              </p>
            </div>
            <Status :row="batches[index]" />
          </div>
          <div class="text-xs text-regular">
            {{ batches[index].codeCount }} 个邀请码 · 每码最多
            {{ batches[index].maxUsesPerCode }} 次
          </div>
          <Usage :row="batches[index]" />
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs text-secondary">{{
              batches[index].expiresAt
                ? serverTimeToLocal(batches[index].expiresAt) + ' 到期'
                : '永不过期'
            }}</span>
            <Actions :row="batches[index]" />
          </div>
        </div>
      </template>
      <template #empty>
        <div class="py-6 text-center text-sm text-secondary">
          {{ loading ? '正在加载邀请码批次…' : '暂无邀请码批次' }}
        </div>
      </template>
    </ElTablePlus>
  </div>
</template>

<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core'
import { ElTableColumn } from 'element-plus'
import EyeIcon from '~icons/heroicons/eye'
import TrashIcon from '~icons/heroicons/trash'
import type { InviteBatchVO } from '~/api/admin/admin-registration'
import { isInviteBatchExpired } from '~/utils/registration-invite'
import { serverTimeToLocal } from '~/utils/server-time'

const props = defineProps<{
  batches: Readonly<InviteBatchVO>[]
  now: number
  loading: boolean
  disabled: boolean
  pending: Set<number>
}>()
const emit = defineEmits<{
  view: [batch: InviteBatchVO]
  remove: [batch: InviteBatchVO]
  toggle: [batch: InviteBatchVO]
}>()

const BatchColumn = ElTableColumn<InviteBatchVO>
const [DefineStatus, Status] = createReusableTemplate<{ row: InviteBatchVO }>()
const [DefineUsage, Usage] = createReusableTemplate<{ row: InviteBatchVO }>()
const [DefineActions, Actions] = createReusableTemplate<{ row: InviteBatchVO }>()

const expired = (batch: InviteBatchVO) => isInviteBatchExpired(batch, props.now)
const percentage = (batch: InviteBatchVO) =>
  batch.maxUseCount > 0 ? Math.min(100, Math.round((batch.usedCount / batch.maxUseCount) * 100)) : 0
</script>

<style scoped>
.zf-invite-table {
  @apply px-1 sm:px-4;
}

@container invite (min-width: 1040px) {
  .zf-invite-table {
    @apply px-5;
  }
}
</style>
