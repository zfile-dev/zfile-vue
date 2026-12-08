<template>
  <el-table-column label="优先级" width="88" align="center">
    <template #default="{ $index }">
      <div class="flex items-center justify-center gap-1.5">
        <div
          data-storage-rule-drag-handle
          class="zf-storage-rule-handle"
          role="button"
          aria-label="拖拽调整优先级"
          title="拖拽调整优先级"
        >
          <Bars3Icon class="h-4 w-4" />
        </div>
        <span class="zf-rule-priority">{{ formatRulePriority($index) }}</span>
      </div>
    </template>
  </el-table-column>

  <el-table-column label="规则描述" min-width="180">
    <template #default="{ row }">
      <div class="flex min-w-0 items-center gap-2">
        <span
          v-if="row.description"
          class="truncate font-medium text-regular"
          :title="row.description"
        >
          {{ row.description }}
        </span>
        <span v-else class="italic text-placeholder">无描述</span>
        <RuleStatusBadge
          :start="row.effectiveStartTime"
          :end="row.effectiveEndTime"
          size="sm"
          class="shrink-0"
        />
      </div>
    </template>
  </el-table-column>

  <slot></slot>

  <el-table-column label="操作" :width="actionsWidth" align="center" fixed="right">
    <template #default="{ row, $index }">
      <div class="flex items-center justify-center gap-1">
        <StorageRuleRowActions
          @edit="emit('edit', $index)"
          @copy="emit('copy', $index)"
          @delete="emit('delete', $index)"
        >
          <template v-if="$slots['actions-before']" #before>
            <slot name="actions-before" :row="row" :index="$index"></slot>
          </template>
        </StorageRuleRowActions>
      </div>
    </template>
  </el-table-column>
</template>

<script setup lang="ts">
import RuleStatusBadge from '~/components/admin/storage-rule/RuleStatusBadge.vue'
import StorageRuleRowActions from '~/components/admin/storage-rule/StorageRuleRowActions.vue'
import { formatRulePriority } from '~/composables/admin/storage/useStorageRulePage'
import Bars3Icon from '~icons/heroicons/bars-3'

withDefaults(defineProps<{ actionsWidth?: number | string }>(), { actionsWidth: 132 })

const emit = defineEmits<{
  edit: [index: number]
  copy: [index: number]
  delete: [index: number]
}>()
</script>
